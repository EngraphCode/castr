/**
 * The schemas a test gives, by the address of the resource each is in, and what a reference from
 * one of them leads to.
 */

import type { JsonValue } from '../../refusals/judge.js';

import { readReference } from '../slice/grammar/reference.js';
import type { Steps } from '../types/place.js';

import { entriesIn, isObject, listIn, own, textIn } from './members.js';
import type { JsonObject } from './members.js';

/** Where a schema is: a resource, and the steps that lead to it there. */
export interface Spot {
  readonly resource: string;
  readonly steps: Steps;
}

interface Found {
  readonly spot: Spot;
  /** The dynamic anchor the reference named, where it named one. */
  readonly dynamic?: string;
}

interface Held {
  readonly schema: JsonValue;
  readonly anchors: Map<string, Steps>;
  readonly dynamicAnchors: Map<string, Steps>;
}

const SCHEMAS_BY_NAME = [
  'properties',
  'patternProperties',
  'dependentSchemas',
  '$defs',
  'definitions',
];
const LISTS_OF_SCHEMAS = ['allOf', 'anyOf', 'oneOf', 'prefixItems'];
const SCHEMAS = [
  'items',
  'contains',
  'additionalProperties',
  'propertyNames',
  'if',
  'then',
  'else',
  'not',
  'unevaluatedItems',
  'unevaluatedProperties',
  'contentSchema',
];

/** Each schema directly inside another, and the steps that lead to it. */
function schemasIn(schema: JsonObject): readonly (readonly [Steps, JsonValue])[] {
  return [
    ...SCHEMAS_BY_NAME.filter((key) => isObject(own(schema, key))).flatMap((key) =>
      entriesIn(schema, key).map(([name, inner]) => [[key, name], inner] as const),
    ),
    ...LISTS_OF_SCHEMAS.flatMap((key) =>
      (listIn(schema, key) ?? []).map((inner, index) => [[key, String(index)], inner] as const),
    ),
    ...SCHEMAS.flatMap((key) => {
      const inner = own(schema, key);
      return inner === undefined ? [] : [[[key], inner] as const];
    }),
  ];
}

/** An address with its fragment apart, completed from the one it stands in. */
function addressOf(
  reference: string,
  base?: string,
): { readonly resource: string; readonly fragment: string } {
  const url = new URL(reference, base);
  const fragment = url.hash;
  url.hash = '';
  return { resource: url.href, fragment };
}

function member(value: JsonValue, step: string): JsonValue | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  return Object.entries(value).find(([key]) => key === step)?.[1];
}

export class Resources {
  readonly #held = new Map<string, Held>();
  /** The address a schema was given at, where it says that it has another. */
  readonly #known = new Map<string, string>();

  /** Adds a schema that was got at an address, and each resource inside it. */
  add(address: string, schema: JsonValue): void {
    const { resource } = addressOf(address);
    const id = isObject(schema) ? textIn(schema, '$id') : undefined;
    const said = id === undefined ? resource : addressOf(id, resource).resource;
    this.#known.set(resource, said);
    this.#hold(said, schema);
  }

  #hold(resource: string, schema: JsonValue): void {
    const held: Held = { schema, anchors: new Map(), dynamicAnchors: new Map() };
    this.#held.set(resource, held);
    this.#walk({ resource, steps: [] }, schema, held);
  }

  #walk({ resource, steps }: Spot, schema: JsonValue, held: Held): void {
    if (!isObject(schema)) {
      return;
    }
    const anchor = textIn(schema, '$anchor');
    if (anchor !== undefined) {
      held.anchors.set(anchor, steps);
    }
    const dynamic = textIn(schema, '$dynamicAnchor');
    if (dynamic !== undefined) {
      held.dynamicAnchors.set(dynamic, steps);
    }
    for (const [more, inner] of schemasIn(schema)) {
      const id = isObject(inner) ? textIn(inner, '$id') : undefined;
      if (id === undefined) {
        this.#walk({ resource, steps: [...steps, ...more] }, inner, held);
      } else {
        this.#hold(addressOf(id, resource).resource, inner);
      }
    }
  }

  #heldAt(resource: string): Held {
    const held = this.#held.get(resource);
    if (held === undefined) {
      throw new Error(`no schema was given at ${resource}`);
    }
    return held;
  }

  /** What a reference leads to, completed from the resource it stands in. */
  find(reference: string, base?: string): Found {
    const { resource: asked, fragment } = addressOf(reference, base);
    const resource = this.#known.get(asked) ?? asked;
    const read = readReference(fragment);
    if (!read.ok || read.value.to === 'another document') {
      throw new Error(`${reference} is not a reference that can be followed`);
    }
    if (read.value.to === 'steps') {
      return { spot: this.#walked(resource, read.value.steps) };
    }
    const { name } = read.value;
    const { anchors, dynamicAnchors } = this.#heldAt(resource);
    const dynamic = dynamicAnchors.get(name);
    const steps = dynamic ?? anchors.get(name);
    if (steps === undefined) {
      throw new Error(`${reference} names no anchor of ${resource}`);
    }
    return { spot: { resource, steps }, ...(dynamic !== undefined && { dynamic: name }) };
  }

  /** The spot some steps lead to, which is in a resource of its own where they pass into one. */
  #walked(start: string, steps: Steps): Spot {
    let resource = start;
    let within: Steps = [];
    let value = this.#heldAt(start).schema;
    for (const step of steps) {
      const inner = member(value, step);
      if (inner === undefined) {
        throw new Error(`nothing is at ${steps.join(' ')} in ${start}`);
      }
      value = inner;
      within = [...within, step];
      const id = isObject(inner) ? own(inner, '$id') : undefined;
      const entered = typeof id === 'string' ? addressOf(id, resource).resource : undefined;
      if (entered !== undefined && this.#held.get(entered)?.schema === inner) {
        resource = entered;
        within = [];
      }
    }
    return { resource, steps: within };
  }

  /** The schema at a spot. */
  at({ resource, steps }: Spot): JsonValue {
    let value = this.#heldAt(resource).schema;
    for (const step of steps) {
      value = member(value, step) ?? null;
    }
    return value;
  }

  /** Where each dynamic anchor of a resource is. */
  dynamicAnchorsOf(resource: string): ReadonlyMap<string, Steps> {
    return this.#heldAt(resource).dynamicAnchors;
  }

  /** The resource a schema is, where it stands in another and has an address of its own. */
  ownAddress(schema: JsonValue, base: string): string | undefined {
    const id = isObject(schema) ? textIn(schema, '$id') : undefined;
    return id === undefined ? undefined : addressOf(id, base).resource;
  }
}
