/**
 * The printed module of types: what a typed HTTP client reads an API from.
 *
 * It exports `paths`, `operations`, `components`, `webhooks` and `$defs`, as the rows of
 * the specification's Appendix B.4 say. A named schema is written once, at
 * `components["schemas"]` under its source's own name, and everything else refers to it
 * there. What has no row is refused.
 */

import { SyntaxKind, factory } from 'typescript';
import type { Statement, TypeNode } from 'typescript';

import { DOCUMENT } from '../../../build.js';
import type { Method, Shape } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { definitionAt } from '../../../root.js';
import type { Defined, Root, RootApi, RootPath } from '../../../root.js';
import { exportedInterface, identifier, print } from '../../tree.js';
import { refusedDocuments } from '../documents.js';
import { allOf, mapped, notYetBuilt } from '../refusal.js';
import { printMethod } from '../../grammar/method.js';
import type { ModelPlace, Written } from '../refusal.js';

import { withNoType } from './cycle.js';
import { refusedOfApi } from './facts.js';
import {
  absent,
  distinct,
  placeOf,
  required,
  signature,
  typeAt,
  typeOfAll,
  typeOfMembers,
} from './members.js';
import type { Member } from './members.js';
import { PartWriter, noParameters, refusedNamedParts } from './parts.js';
import { writeType } from './schema.js';
import type { Scope } from './scope.js';

const THE_DOCUMENT: ModelPlace = { definition: { resource: DOCUMENT, place: [] }, steps: [] };

const METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'] as const;

function isWritten({ method }: Method): boolean {
  return METHODS.some((one) => one === method);
}

/** The name a source gave a schema, where it stands among the document's named schemas. */
function nameOf({ id }: Defined<'shape'>): string | undefined {
  const [step, ...rest] = id.place;
  if (step?.step !== 'named' || rest.length > 0) {
    return undefined;
  }
  const { step: _step, name, ...left } = step;
  nothingElse(left);
  return name;
}

/** Names a schema the document holds by its place in `components`. */
function referencesIn(root: Root): Scope['refer'] {
  return (to, at) => {
    const definition = definitionAt(root, 'shape', to);
    const name = definition && nameOf(definition);
    return name === undefined
      ? notYetBuilt(at, 'references', 'the document holds no schema of this name')
      : { ok: true, value: typeAt('components', 'schemas', name) };
  };
}

function exportedType(name: string, members: readonly Member[]): Statement {
  return members.length === 0
    ? factory.createTypeAliasDeclaration(
        [factory.createModifier(SyntaxKind.ExportKeyword)],
        identifier(name),
        undefined,
        typeOfMembers(members),
      )
    : exportedInterface(identifier(name), members.map(signature));
}

class ModuleWriter {
  readonly #root: Root;
  readonly #scope: Scope;
  readonly #parts: PartWriter;

  constructor(root: Root) {
    const refer = referencesIn(root);
    this.#root = root;
    this.#scope = { write: (shape: Shape, at) => writeType(shape, at, refer), refer };
    this.#parts = new PartWriter(root, this.#scope);
  }

  write(api: RootApi): Written<string> {
    const operations: Written<Member>[] = [];
    const paths = (api.paths ?? []).map((stated) => {
      // Its text is written, and `faultsIn` finds one that is not its parts.
      const { template, path: _parts, item, ...left } = stated;
      nothingElse(left);
      return mapped(this.#path(item, operations), (type) => required(template, type));
    });
    const exported = (name: string, members: readonly Written<Member>[]): Written<Statement> =>
      mapped(distinct(members, THE_DOCUMENT), (all) => exportedType(name, all));
    const statements = allOf([
      ...refusedDocuments(this.#root),
      ...refusedOfApi(api, THE_DOCUMENT),
      ...refusedNamedParts(this.#root),
      exported('paths', paths),
      exported('operations', operations),
      exported('components', [this.#schemas()]),
      exported('webhooks', []),
      exported('$defs', []),
    ]);
    return mapped(statements, print);
  }

  #schemas(): Written<Member> {
    const untyped = withNoType(this.#root);
    const schemas = this.#root.definitions.shape.map((definition): Written<Member> => {
      const at = placeOf(definition);
      const name = nameOf(definition);
      if (name === undefined) {
        return notYetBuilt(at, 'schemas', 'a schema with no name of its own');
      }
      const why = untyped.get(definition);
      if (why !== undefined) {
        return notYetBuilt(at, 'schemas', why);
      }
      return mapped(this.#scope.write(definition.is, at), (type) => required(name, type));
    });
    return mapped(typeOfAll(schemas, THE_DOCUMENT), (type) => required('schemas', type));
  }

  /** The type of a path. Each operation with a name is put among the operations. */
  #path(use: RootPath['item'], operations: Written<Member>[]): Written<TypeNode> {
    const used = this.#parts.used('path-item', use, THE_DOCUMENT);
    if (!used.ok) {
      return used;
    }
    const { is } = used.value;
    const at = placeOf(used.value);
    if (is.operations.length === 0 && is.parameters.length > 0) {
      return notYetBuilt(at, 'paths', 'parameters and no operation');
    }
    const shared = allOf(is.parameters.map((one) => this.#parts.used('parameter', one, at)));
    if (!shared.ok) {
      return shared;
    }
    const held = is.operations.map(({ method, operation: one, ...left }): Written<Member> => {
      nothingElse(left);
      if (!isWritten(method)) {
        return notYetBuilt(at, 'methods', method.method);
      }
      const operation = this.#parts.used('operation', one, at);
      if (!operation.ok) {
        return operation;
      }
      const { name } = operation.value.is;
      const type = this.#parts.operation(operation.value, shared.value);
      if (name !== undefined) {
        operations.push(mapped(type, (written) => required(name, written)));
      }
      return mapped(type, (written) =>
        required(printMethod(method), name === undefined ? written : typeAt('operations', name)),
      );
    });
    const missing = METHODS.filter(
      (key) => !is.operations.some(({ method }) => method.method === key),
    );
    return typeOfAll(
      [
        { ok: true, value: noParameters() },
        ...held,
        ...missing.map((key): Written<Member> => ({ ok: true, value: absent(key) })),
      ],
      at,
    );
  }
}

/** The text of the module of types of a document, or every refusal in it. */
export function writeTypesModule(root: Root): Written<string> {
  const { entry } = root;
  return entry.entry === 'api'
    ? new ModuleWriter(root).write(entry.api)
    : notYetBuilt(placeOf({ id: entry.at }), 'a module of types', 'a document of one shape');
}
