/**
 * Writes what an OpenAPI document says of the API as a whole, and what its parts share:
 * the schemas, the security schemes and the tags, each under its own name.
 */

import type { Api, Operation, Use } from '../../../boundary.js';
import type { JsonValue } from '../../../../refusals/judge.js';
import type { DefinitionId, Step } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { resolvedIn } from '../../../shapes.js';
import { definitionAt, partsOf } from '../../../root.js';
import type { Defined } from '../../../root.js';

import { printTemplate } from '../../grammar/path-template.js';

import { object, objectOf, placeOf } from './writing.js';
import type { Writing } from './writing.js';

type Server = Api['servers'][number];
type Variable = Server['variables'] extends ReadonlyMap<string, infer V> ? V : never;
type Link = NonNullable<Api['more']>;
type Security = Api['security'];

/** A server a document has where it names none. */
const NO_SERVER: JsonValue = [{ url: '/' }];

/** What is said of an API, all but its paths and its components. */
export function writeApi(
  writing: Writing,
  api: Omit<Api, 'paths'>,
  id: DefinitionId,
): Readonly<Record<string, JsonValue | undefined>> {
  const {
    title,
    version,
    summary,
    description,
    more,
    servers,
    security,
    tags,
    terms,
    contact,
    licence,
    webhooks,
    extensions,
    informationExtensions,
    componentsExtensions,
    pathsExtensions,
    ...left
  } = api;
  const others = {
    terms,
    contact,
    licence,
    webhooks,
    extensions,
    informationExtensions,
    componentsExtensions,
    pathsExtensions,
  };
  writing.others(placeOf(id), 'an API', others, left);
  const written = servers.map((server) => writeServer(writing, server, id));
  return {
    info: object({ title, version, summary, description }),
    servers: written.length === 0 ? undefined : writing.fact(id, 'servers', written, NO_SERVER),
    security: security.length === 0 ? undefined : writeSecurity(writing, security, id),
    tags: tags.length === 0 ? undefined : tags.map((tag) => writeTag(writing, tag, id)),
    externalDocs: more && writeLink(writing, more, id),
  };
}

function writeServer(writing: Writing, server: Server, api: DefinitionId): JsonValue {
  const { address, description, variables, name, extensions, ...left } = server;
  writing.others(placeOf(api), 'a server', { name, extensions }, left);
  return object({
    url: printTemplate(address),
    description,
    variables:
      variables.size === 0
        ? undefined
        : objectOf(
            [...variables].map(([key, variable]) => [key, writeVariable(writing, variable, api)]),
          ),
  });
}

function writeLink(writing: Writing, link: Link, of: DefinitionId): JsonValue {
  const { url, description, extensions, ...left } = link;
  writing.others(placeOf(of), 'external documentation', { extensions }, left);
  return object({ url, description });
}

function writeVariable(writing: Writing, variable: Variable, api: DefinitionId): JsonValue {
  const { default: usual, allowed, description, extensions, ...left } = variable;
  writing.others(placeOf(api), 'a variable of a server', { extensions }, left);
  return object({ default: usual, enum: allowed && [...allowed], description });
}

export function writeSecurity(writing: Writing, security: Security, of: DefinitionId): JsonValue {
  return security.map((requirement) =>
    objectOf(
      requirement.map(({ scheme, asks, ...left }) => {
        nothingElse(left);
        return [nameAt(writing, 'scheme', scheme, of), [...asks]];
      }),
    ),
  );
}

/** A tag by its name, whether the document declares it or not. */
export function writeTagUsed(
  writing: Writing,
  tag: Operation['tags'][number],
  operation: DefinitionId,
): JsonValue {
  if (tag.target.state !== 'undeclared') {
    return nameAt(writing, 'tag', tag, operation);
  }
  const { state: _state, called, ...left } = tag.target;
  nothingElse(left);
  if (called.by === 'reference') {
    const { by: _by, reference: _reference, ...others } = called;
    nothingElse(others);
    writing.unsayable(placeOf(operation), 'a tag', 'it is referred to, and not named');
    return null;
  }
  const { by: _by, name, ...others } = called;
  nothingElse(others);
  return name;
}

/** The name of a scheme or a tag that the document holds. */
function nameAt<K extends 'scheme' | 'tag'>(
  writing: Writing,
  kind: K,
  edge: Use<K>['edge'],
  from: DefinitionId,
): string {
  const { kind: _kind, target, ...left } = edge;
  nothingElse(left);
  const to = resolvedIn(target);
  const found = to && definitionAt(writing.root, kind, to);
  const name = found && sharedName(found.id);
  if (name === undefined) {
    writing.owed(placeOf(from), 'a name of nothing', kind);
  }
  return name ?? '';
}

/** The name a shared definition is filed under, where that is all that says where it is. */
function sharedName({ place }: DefinitionId): string | undefined {
  const [step, ...deeper] = place;
  return deeper.length === 0 ? nameIn(step) : undefined;
}

function nameIn(step: Step | undefined): string | undefined {
  if (step?.step === 'named') {
    const { step: _step, name, ...left } = step;
    nothingElse(left);
    return name;
  }
  if (step?.step === 'part') {
    const { step: _step, kind: _kind, name, ...left } = step;
    nothingElse(left);
    return name;
  }
  return undefined;
}

function writeTag(writing: Writing, use: Use<'tag'>, api: DefinitionId): JsonValue {
  const { target } = use.edge;
  const step = resolvedIn(target)?.place ?? [];
  const found = writing.part('tag', use, api, ...step);
  if (found === undefined) {
    return null;
  }
  const { name, description, summary, more, parent, kind, extensions, ...left } = found.is;
  writing.others(placeOf(found.id), 'a tag', { summary, more, parent, kind, extensions }, left);
  return object({ name, description });
}

/** The schemas and the security schemes, or nothing where there are none. */
export function writeComponents(writing: Writing): JsonValue | undefined {
  const { shape, scheme } = writing.root.definitions;
  const schemas = writeShared(writing, shape, ({ id, is }) => writing.shape(is, placeOf(id)));
  const securitySchemes = writeShared(writing, partsOf(scheme), (one) => writeScheme(writing, one));
  return schemas === undefined && securitySchemes === undefined
    ? undefined
    : object({ schemas, securitySchemes });
}

function writeShared<K extends 'shape' | 'scheme'>(
  writing: Writing,
  definitions: readonly Defined<K>[],
  write: (definition: Defined<K>) => JsonValue,
): JsonValue | undefined {
  const named = definitions.map((one): readonly [string, JsonValue] => {
    const name = sharedName(one.id);
    if (name === undefined) {
      writing.owed(placeOf(one.id), 'a definition', 'it is not filed under a name');
    }
    writing.write(one);
    return [name ?? '', write(one)];
  });
  return named.length === 0 ? undefined : objectOf(named);
}

function writeScheme(writing: Writing, { id, is }: Defined<'scheme'>): JsonValue {
  const { description, deprecated, by, extensions, ...left } = is;
  writing.others(placeOf(id), 'a security scheme', { extensions }, left);
  if (deprecated) {
    writing.unsayable(placeOf(id), 'a security scheme', 'it is deprecated');
  }
  if (by.scheme !== 'http') {
    writing.owed(placeOf(id), 'a kind of security scheme', by.scheme);
    return null;
  }
  const { scheme: type, name: scheme, bearerFormat, ...others } = by;
  nothingElse(others);
  return object({ type, description, scheme, bearerFormat });
}
