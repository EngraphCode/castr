/**
 * Schemas of Draft 2020-12 made by chance, and values to ask of them. Each schema holds another
 * resource, references between the two, and a dynamic anchor in both, since those are what a
 * converter and a judge are likeliest to get wrong. A seed gives the same ones on every run.
 */

import type { JsonValue } from '../../refusals/judge.js';

import { isObject } from './members.js';
import type { JsonObject } from './members.js';

/** Where a schema made here says it is. */
export const ADDRESS = 'https://chance.example/r';

const NAMES = ['a', 'b', 'c'];
const REFERENCES = ['r#/$defs/x', 'r#/$defs/y', 'r#/$defs/z', 'o', 'o#/$defs/in', 'o#d'];
const IN_SCOPE = ['#d', 'o#d', 'r#/$defs/x'];
const SIMPLE: readonly JsonValue[] = [
  true,
  false,
  { type: 'string' },
  { type: 'number' },
  { type: 'object' },
  { type: 'array' },
  {},
  { const: 1 },
  { enum: ['a', 1, null] },
];

export class Chance {
  #state: number;

  constructor(seed: number) {
    this.#state = seed;
  }

  below(count: number): number {
    this.#state = (this.#state * 48271) % 2147483647;
    return this.#state % count;
  }

  /** Whether one of so many happened. */
  oneIn(count: number): boolean {
    return this.below(count) === 0;
  }

  pick<Member>(from: readonly Member[]): Member {
    const member = from[this.below(from.length)];
    if (member === undefined) {
      throw new Error('nothing to pick from');
    }
    return member;
  }

  list<Member>(least: number, most: number, make: () => Member): Member[] {
    return Array.from({ length: least + this.below(most - least + 1) }, make);
  }
}

type Keyword = (chance: Chance, depth: number) => JsonObject;

function schemas(chance: Chance, depth: number): JsonValue[] {
  return chance.list(1, 2, () => schemaOf(chance, depth));
}

function byName(chance: Chance, depth: number, names = NAMES): JsonObject {
  return Object.fromEntries(
    chance.list(1, 2, () => [chance.pick(names), schemaOf(chance, depth)] as const),
  );
}

/** Nothing, as often as not. */
function perhaps(chance: Chance, make: () => JsonObject): JsonObject {
  return chance.oneIn(2) ? make() : {};
}

/** What is left over is refused more often than it is given a shape. */
function leftOver(chance: Chance, depth: number): JsonValue {
  return chance.oneIn(4) ? schemaOf(chance, depth) : false;
}

const KEYWORDS: readonly Keyword[] = [
  (chance, depth) => ({ properties: byName(chance, depth) }),
  (chance, depth) => ({ patternProperties: byName(chance, depth, ['^a', 'b', 'c$']) }),
  (chance, depth) => ({ additionalProperties: schemaOf(chance, depth) }),
  (chance, depth) => ({ unevaluatedProperties: leftOver(chance, depth) }),
  (chance, depth) => ({ unevaluatedItems: leftOver(chance, depth) }),
  (chance, depth) => ({ prefixItems: schemas(chance, depth) }),
  (chance, depth) => ({ items: schemaOf(chance, depth) }),
  (chance, depth) => ({
    contains: schemaOf(chance, depth),
    ...perhaps(chance, () => ({ minContains: chance.below(3) })),
    ...perhaps(chance, () => ({ maxContains: chance.below(3) })),
  }),
  (chance, depth) => ({ allOf: schemas(chance, depth) }),
  (chance, depth) => ({ anyOf: schemas(chance, depth) }),
  (chance, depth) => ({ oneOf: schemas(chance, depth) }),
  (chance, depth) => ({ not: schemaOf(chance, depth) }),
  (chance, depth) => ({
    if: schemaOf(chance, depth),
    ...perhaps(chance, () => ({ then: schemaOf(chance, depth) })),
    ...perhaps(chance, () => ({ else: schemaOf(chance, depth) })),
  }),
  (chance, depth) => ({ dependentSchemas: byName(chance, depth) }),
  (chance) => ({ dependentRequired: { [chance.pick(NAMES)]: [chance.pick(NAMES)] } }),
  (chance) => ({ required: [chance.pick(NAMES)] }),
  (chance) => ({ minItems: chance.below(3) }),
  (chance) => ({ maxProperties: chance.below(3) }),
  () => ({ uniqueItems: true }),
  (chance, depth) => ({
    propertyNames: chance.pick([{ maxLength: 0 }, { enum: ['a', 'b'] }, schemaOf(chance, depth)]),
  }),
  (chance) => ({ type: chance.pick(['object', 'array', ['object', 'string'], 'integer']) }),
  (chance) => ({ $ref: chance.pick(REFERENCES) }),
  (chance) => ({ $dynamicRef: chance.pick(IN_SCOPE) }),
];

function schemaOf(chance: Chance, depth: number): JsonValue {
  return depth === 0 || chance.oneIn(8) ? chance.pick(SIMPLE) : keywordsOf(chance, depth);
}

function keywordsOf(chance: Chance, depth: number): JsonObject {
  return Object.assign({}, ...chance.list(1, 3, () => chance.pick(KEYWORDS)(chance, depth - 1)));
}

/** A schema that can hold a word beside it. */
function wordy(schema: JsonValue): JsonObject {
  return isObject(schema) ? schema : { allOf: [schema] };
}

export function madeSchema(chance: Chance): JsonObject {
  return {
    ...keywordsOf(chance, 3),
    $id: ADDRESS,
    $defs: {
      x: schemaOf(chance, 2),
      y: schemaOf(chance, 1),
      z: schemaOf(chance, 1),
      o: {
        $id: 'o',
        properties: { c: { $dynamicRef: '#d' } },
        ...perhaps(chance, () => ({ unevaluatedProperties: false })),
        $defs: {
          in: schemaOf(chance, 1),
          there: { ...wordy(schemaOf(chance, 1)), $dynamicAnchor: 'd' },
        },
      },
      here: { ...wordy(schemaOf(chance, 1)), $dynamicAnchor: 'd' },
    },
  };
}

export function madeValue(chance: Chance, depth = 3): JsonValue {
  if (depth === 0 || chance.oneIn(2)) {
    return chance.pick([1, 'a', null, 1.5, true]);
  }
  return chance.oneIn(3)
    ? chance.list(0, 3, () => madeValue(chance, depth - 1))
    : Object.fromEntries(
        chance.list(0, 3, () => [chance.pick(NAMES), madeValue(chance, depth - 1)] as const),
      );
}
