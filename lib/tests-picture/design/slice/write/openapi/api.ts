/**
 * Writes what an OpenAPI document says of the API as a whole, and what its parts share:
 * the schemas, the security schemes and the tags, each under its own name.
 */

import type { JsonValue } from '../../../../refusals/judge.js';
import type { DefinitionId, Step } from '../../../model.js';
import { definitionAt } from '../../../root.js';
import type { Defined, RootApi, RootOperation, UseOf } from '../../../root.js';

import { object, objectOf, placeOf } from './writing.js';
import type { Writing } from './writing.js';

type Server = RootApi['servers'][number];
type Security = RootApi['security'];
type Shared = Extract<Step, { readonly step: 'named' | 'part' }>;

/** A server a document has where it names none. */
const NO_SERVER: JsonValue = [{ url: '/' }];

/** What is said of an API, all but its paths and its components. */
export function writeApi(
  writing: Writing,
  api: Omit<RootApi, 'paths'>,
  id: DefinitionId,
): Readonly<Record<string, JsonValue | undefined>> {
  const { title, version, summary, description, more, servers, security, tags, ...others } = api;
  writing.others(placeOf(id), 'an API', others);
  const written = servers.map((server) => writeServer(writing, server, id));
  return {
    info: object({ title, version, summary, description }),
    servers: written.length === 0 ? undefined : writing.fact(id, 'servers', written, NO_SERVER),
    security: security.length === 0 ? undefined : writeSecurity(writing, security, id),
    tags: tags.length === 0 ? undefined : tags.map((tag) => writeTag(writing, tag, id)),
    externalDocs: more && object({ ...more }),
  };
}

/** A server by its address's own text, whose parts are there for other writers. */
function writeServer(writing: Writing, server: Server, api: DefinitionId): JsonValue {
  const { template, address: _parts, description, variables, ...others } = server;
  writing.others(placeOf(api), 'a server', others);
  return object({
    url: template,
    description,
    variables:
      variables.size === 0
        ? undefined
        : objectOf(
            [...variables].map(([name, { default: usual, allowed, description: words }]) => [
              name,
              object({ default: usual, enum: allowed && [...allowed], description: words }),
            ]),
          ),
  });
}

export function writeSecurity(writing: Writing, security: Security, of: DefinitionId): JsonValue {
  return security.map((requirement) =>
    objectOf(
      requirement.map(({ scheme, asks }) => [nameAt(writing, 'scheme', scheme, of), [...asks]]),
    ),
  );
}

/** A tag by its name, whether the document declares it or not. */
export function writeTagUsed(
  writing: Writing,
  tag: RootOperation['tags'][number],
  operation: DefinitionId,
): JsonValue {
  return tag.target.state === 'undeclared'
    ? tag.target.name
    : nameAt(writing, 'tag', tag, operation);
}

/** The name of a scheme or a tag that the document holds. */
function nameAt<K extends 'scheme' | 'tag'>(
  writing: Writing,
  kind: K,
  { target }: UseOf<K>['edge'],
  from: DefinitionId,
): string {
  const found =
    target.state === 'resolved' ? definitionAt(writing.root, kind, target.to) : undefined;
  const name = found && sharedName(found.id);
  if (name === undefined) {
    writing.owed(placeOf(from), 'a name of nothing', kind);
  }
  return name ?? '';
}

/** The name a shared definition is filed under, where that is all that says where it is. */
function sharedName({ place }: DefinitionId): string | undefined {
  const [step, ...deeper] = place;
  return deeper.length === 0 && isShared(step) ? step.name : undefined;
}

function isShared(step: Step | undefined): step is Shared {
  return step?.step === 'named' || step?.step === 'part';
}

function writeTag(writing: Writing, use: UseOf<'tag'>, api: DefinitionId): JsonValue {
  const { target } = use.edge;
  const step = target.state === 'resolved' ? target.to.place : [];
  const found = writing.part('tag', use, api, ...step);
  if (found === undefined) {
    return null;
  }
  const { name, description, ...others } = found.is;
  writing.others(placeOf(found.id), 'a tag', others);
  return object({ name, description });
}

/** The schemas and the security schemes, or nothing where there are none. */
export function writeComponents(writing: Writing): JsonValue | undefined {
  const { shape, scheme } = writing.root.definitions;
  const schemas = writeShared(writing, shape, ({ id, is }) => writing.shape(is, placeOf(id)));
  const securitySchemes = writeShared(writing, scheme, (one) => writeScheme(writing, one));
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
  const { description, deprecated, by, ...others } = is;
  writing.others(placeOf(id), 'a security scheme', others);
  if (deprecated) {
    writing.unsayable(placeOf(id), 'a security scheme', 'it is deprecated');
  }
  if (by.scheme !== 'http') {
    writing.owed(placeOf(id), 'a kind of security scheme', by.scheme);
    return null;
  }
  const { scheme: type, name: scheme, bearerFormat, ...rest } = by;
  writing.others(placeOf(id), 'a security scheme', rest);
  return object({ type, description, scheme, bearerFormat });
}
