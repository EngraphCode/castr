/**
 * Every schema of a document as JSON Schema 2020-12, at the addresses the Zod module has.
 *
 * A schema refers to the document's named schemas by `#/$defs/`, so it needs them at the
 * root of whatever it is put in. `alone` puts one schema with those it uses; `together`
 * gives several with one set of definitions, for a caller's own root.
 */

import type { Root } from '../../../root.js';
import { lookIn } from '../../look.js';
import type { Result } from '../../result.js';
import { mapped } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';
import { RegistryWriter } from '../registries.js';
import type { Format } from '../registries.js';

import { writeReference } from './reference.js';
import { writeSchema } from './schema.js';
import type { JsonSchema } from './scope.js';

/** A schema, and the names of the definitions it refers to itself. */
interface Referring {
  readonly schema: JsonSchema;
  readonly uses: ReadonlySet<string>;
}

type Node =
  | { readonly is: 'schema'; readonly written: Referring }
  | { readonly is: 'registry'; readonly members: ReadonlyMap<string, Node> };

export interface JsonSchemas {
  readonly root: Node;
  /** The document's named schemas, by their own names. */
  readonly definitions: ReadonlyMap<string, Referring>;
}

type Address = readonly string[];

const DIALECT = 'https://json-schema.org/draft/2020-12/schema';

class SchemaFormat implements Format<Node> {
  readonly #root: Root;
  readonly #definitions = new Map<string, Referring>();

  constructor(root: Root) {
    this.#root = root;
  }

  get definitions(): ReadonlyMap<string, Referring> {
    return this.#definitions;
  }

  readonly component: Format<Node>['component'] = ({ id, is }) =>
    mapped(this.#write(is, { definition: id, steps: [] }), (written) => {
      const [step] = id.place;
      if (step?.step === 'named') {
        this.#definitions.set(step.name, written);
      }
      return { is: 'schema', written };
    });

  readonly write: Format<Node>['write'] = (shape, at) =>
    mapped(this.#write(shape, at), (written) => ({ is: 'schema', written }));

  readonly registry: Format<Node>['registry'] = (entries) => ({
    is: 'registry',
    members: new Map(entries),
  });

  readonly share: Format<Node>['share'] = (value) => value;

  readonly again: Format<Node>['again'] = (value) => value;

  #write(shape: Parameters<typeof writeSchema>[0], at: ModelPlace): Written<Referring> {
    const uses = new Set<string>();
    const schema = writeSchema(shape, at, {
      target: 'json-schema',
      look: lookIn(this.#root),
      refer: (to, from) =>
        mapped(
          writeReference(this.#root, to, from, (name) => ['$defs', name]),
          (reference) => {
            uses.add(reference.name);
            return reference.schema;
          },
        ),
    });
    return mapped(schema, (value) => ({ schema: value, uses }));
  }
}

/** Every schema of a document. */
export function writeJsonSchemas(root: Root): Written<JsonSchemas> {
  const format = new SchemaFormat(root);
  return mapped(new RegistryWriter(root, format).write(), (registries) => ({
    root: format.registry(registries),
    definitions: format.definitions,
  }));
}

/** An address that leads to no schema: a caller's, and no place in the model. */
interface UnknownAddress {
  readonly kind: 'UNKNOWN-ADDRESS';
  readonly address: Address;
  /** How many of its keys lead somewhere. */
  readonly known: number;
}

type Found<T> = Result<T, readonly [UnknownAddress, ...UnknownAddress[]]>;

function writtenAt({ root }: JsonSchemas, address: Address): Found<Referring> {
  let found = root;
  for (const [known, key] of address.entries()) {
    const next = found.is === 'registry' ? found.members.get(key) : undefined;
    if (next === undefined) {
      return { ok: false, error: [{ kind: 'UNKNOWN-ADDRESS', address, known }] };
    }
    found = next;
  }
  return found.is === 'schema'
    ? { ok: true, value: found.written }
    : { ok: false, error: [{ kind: 'UNKNOWN-ADDRESS', address, known: address.length }] };
}

/** The definitions these schemas use, and those that those use, and so on. */
function definitionsOf(
  { definitions }: JsonSchemas,
  schemas: readonly Referring[],
): Readonly<Record<string, JsonSchema>> {
  const used = new Map<string, JsonSchema>();
  // The names still to follow, of each schema on the way here: one may be very far down.
  const open = [...schemas].reverse().map(({ uses }) => uses.values());
  for (let names = open.at(-1); names !== undefined; names = open.at(-1)) {
    const { value: name } = names.next();
    if (name === undefined) {
      open.pop();
      continue;
    }
    const definition = definitions.get(name);
    if (definition !== undefined && !used.has(name)) {
      used.set(name, definition.schema);
      open.push(definition.uses.values());
    }
  }
  return Object.fromEntries(used);
}

/** The schema at an address, whole: it says its dialect and holds the definitions it uses. */
export function alone(schemas: JsonSchemas, ...address: Address): Found<JsonSchema> {
  const written = writtenAt(schemas, address);
  if (!written.ok) {
    return written;
  }
  const $defs = definitionsOf(schemas, [written.value]);
  const value = {
    $schema: DIALECT,
    ...written.value.schema,
    ...(Object.keys($defs).length > 0 && { $defs }),
  };
  return { ok: true, value };
}

interface Together {
  readonly properties: Readonly<Record<string, JsonSchema>>;
  readonly $defs: Readonly<Record<string, JsonSchema>>;
}

/**
 * The schemas at several addresses, each under a name the caller gives it, and the
 * definitions they use between them. Both go in one root: the schemas where the caller
 * wants them, and `$defs` as it is.
 */
export function together(
  schemas: JsonSchemas,
  addresses: ReadonlyMap<string, Address>,
): Found<Together> {
  const written = new Map<string, Referring>();
  const unknown: UnknownAddress[] = [];
  for (const [name, address] of addresses) {
    const found = writtenAt(schemas, address);
    if (found.ok) {
      written.set(name, found.value);
    } else {
      unknown.push(...found.error);
    }
  }
  const [first, ...rest] = unknown;
  if (first !== undefined) {
    return { ok: false, error: [first, ...rest] };
  }
  const value = {
    properties: Object.fromEntries([...written].map(([name, { schema }]) => [name, schema])),
    $defs: definitionsOf(schemas, [...written.values()]),
  };
  return { ok: true, value };
}
