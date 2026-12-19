/**
 * The printed Zod module: every schema of a document at an address made of its source's
 * own names.
 *
 * - `components[name]`: a named schema;
 * - `parameters[operation][location][name]`: what a parameter carries;
 * - `responses[operation][status][media type]`: the content of a response.
 *
 * Those names are keys and never identifiers, so any name will do. The module holds
 * schemas and nothing else a description says. A schema it has no address for is refused.
 */

import type { Expression } from 'typescript';

import type { DefinitionId, Status } from '../../../model.js';
import { definitionAt } from '../../../root.js';
import type { Defined, Kind, Root, RootContent, UseOf } from '../../../root.js';
import { constant, identifier, importNamed, objectNode, print } from '../../tree.js';
import { allOf, joined, mapped, notYetBuilt } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import { DefinitionWriter } from './definitions.js';
import { ZOD } from './scope.js';
import type { Scope } from './scope.js';

type Entry = readonly [string, Expression];

function placeOf({ id }: { readonly id: DefinitionId }): ModelPlace {
  return { definition: id, steps: [] };
}

/** An object of these entries. Two of one name would leave one of them unreachable. */
function writeEntries(entries: readonly Written<Entry>[], at: ModelPlace): Written<Expression> {
  const written = allOf(entries);
  return written.ok && new Map(written.value).size < written.value.length
    ? notYetBuilt(at, 'addresses', 'two schemas of one name')
    : mapped(written, objectNode);
}

/** The name a source gave a schema, where it stands among the document's named schemas. */
function componentName({ id }: Defined<'shape'>): string | undefined {
  const [step, ...rest] = id.place;
  return step?.step === 'named' && rest.length === 0 ? step.name : undefined;
}

/** Writes the registries. `scope` gives it the schemas. */
class RegistryWriter {
  readonly #root: Root;
  readonly #scope: Scope;

  constructor(root: Root, scope: Scope) {
    this.#root = root;
    this.#scope = scope;
  }

  component(definition: Defined<'shape'>): Written<Entry> {
    const at = placeOf(definition);
    const name = componentName(definition);
    return name === undefined
      ? notYetBuilt(at, 'addresses', 'a schema with no name of its own')
      : mapped(this.#scope.refer(definition.id, at), (schema) => [name, schema]);
  }

  parameters(operation: Defined<'operation'>): Written<Entry> {
    const at = placeOf(operation);
    const used = allOf(operation.is.parameters.map((use) => this.#used('parameter', use, at)));
    if (!used.ok) {
      return used;
    }
    const locations = new Set(used.value.map(({ is }) => is.location));
    const entries = [...locations].map((location) => {
      const here = used.value.filter(({ is }) => is.location === location);
      const schemas = here.map((parameter) => this.#parameter(parameter));
      return mapped(writeEntries(schemas, at), (registry): Entry => [location, registry]);
    });
    return this.#ofOperation(operation, entries);
  }

  responses(operation: Defined<'operation'>): Written<Entry> {
    const at = placeOf(operation);
    const { responses } = operation.is;
    return this.#ofOperation(
      operation,
      responses.map(({ on, response }) => this.#response(on, response, at)),
    );
  }

  #used<K extends Kind>(kind: K, { edge }: UseOf<K>, at: ModelPlace): Written<Defined<K>> {
    const { target } = edge;
    const held =
      target.state === 'resolved' ? definitionAt(this.#root, kind, target.to) : undefined;
    return held === undefined
      ? notYetBuilt(at, 'references', 'the document does not hold the target')
      : { ok: true, value: held };
  }

  #ofOperation(
    operation: Defined<'operation'>,
    entries: readonly Written<Entry>[],
  ): Written<Entry> {
    const at = placeOf(operation);
    const { name } = operation.is;
    const known: Written<string> =
      name === undefined
        ? notYetBuilt(at, 'addresses', 'an operation with no name')
        : { ok: true, value: name };
    return joined(known, writeEntries(entries, at), (key, schemas) => [key, schemas]);
  }

  #parameter(parameter: Defined<'parameter'>): Written<Entry> {
    const at = placeOf(parameter);
    const { name, carried } = parameter.is;
    return carried.by === 'shape'
      ? mapped(this.#scope.write(carried.shape, at), (schema) => [name, schema])
      : notYetBuilt(at, 'addresses', 'a parameter carried by a media type');
  }

  #response(on: Status, use: UseOf<'response'>, from: ModelPlace): Written<Entry> {
    if (on.status !== 'code') {
      return notYetBuilt(from, 'addresses', 'a response for more than one status');
    }
    const used = this.#used('response', use, from);
    if (!used.ok) {
      return used;
    }
    const at = placeOf(used.value);
    const content = used.value.is.content.map((one) => this.#content(one, at));
    return mapped(writeEntries(content, at), (schemas) => [String(on.code), schemas]);
  }

  #content({ text, media }: RootContent, from: ModelPlace): Written<Entry> {
    const used = this.#used('media', media, from);
    if (!used.ok) {
      return used;
    }
    const at = placeOf(used.value);
    const { whole, each } = used.value.is;
    return whole === undefined || each !== undefined
      ? notYetBuilt(at, 'addresses', 'content with no one shape for the whole of it')
      : mapped(this.#scope.write(whole, at), (schema) => [text, schema]);
  }
}

/** The refusal of each of these definitions after the first that has its name. */
function repeated<K extends Kind>(
  definitions: readonly Defined<K>[],
  nameOf: (definition: Defined<K>) => string | undefined,
): Written<never>[] {
  const names = definitions.map(nameOf);
  return definitions
    .filter((_one, index) => names[index] !== undefined && names.indexOf(names[index]) < index)
    .map((one) => notYetBuilt(placeOf(one), 'addresses', 'two definitions of one name'));
}

/** The parts of a document whose schemas this module has no address for yet. */
function unaddressed({ definitions, entry }: Root): Written<never>[] {
  const refuse = (why: string) => (one: { readonly id: DefinitionId }) =>
    notYetBuilt(placeOf(one), 'addresses', why);
  return [
    ...(entry.entry === 'shape' ? [{ id: entry.at }] : []).map(refuse('a document of one shape')),
    ...definitions['path-item']
      .filter(({ is }) => is.parameters.length > 0)
      .map(refuse('parameters shared by a path')),
    ...definitions.body.map(refuse('a request body')),
    ...definitions.header.map(refuse('a header')),
    ...repeated(definitions.shape, componentName),
    ...repeated(definitions.operation, ({ is }) => is.name),
  ];
}

/** The text of the Zod module of a document. */
export function writeZodModule(root: Root): Written<string> {
  const definitions = new DefinitionWriter(root);
  const registries = new RegistryWriter(root, definitions);
  const { shape, operation } = root.definitions;
  const exported = (name: string, entries: readonly Written<Entry>[]) =>
    mapped(allOf(entries), (schemas) =>
      constant(identifier(name), objectNode(schemas), 'exported'),
    );
  const written = allOf([
    ...unaddressed(root),
    exported(
      'components',
      shape.map((one) => registries.component(one)),
    ),
    exported(
      'parameters',
      operation.map((one) => registries.parameters(one)),
    ),
    exported(
      'responses',
      operation.map((one) => registries.responses(one)),
    ),
  ]);
  return mapped(written, (statements) =>
    print([importNamed(ZOD, 'zod'), ...definitions.statements, ...statements]),
  );
}
