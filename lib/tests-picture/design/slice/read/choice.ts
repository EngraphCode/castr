/** Schemas that choose between others: any of them, or exactly one. */

import type { Shape, Step } from '../../model.js';
import { atLeastOne } from '../../shapes.js';
import type { Keywords } from './keywords.js';
import { readObject } from './object.js';

/** The keywords that make a schema a choice, and the kind of shape each one is. */
const CHOICES = [
  ['anyOf', 'some'],
  ['oneOf', 'one'],
] as const;

type Choice = (typeof CHOICES)[number];

export function isChoice(schema: Keywords): boolean {
  return CHOICES.some(([keyword]) => schema.peek(keyword) !== undefined);
}

function readBranches(
  schema: Keywords,
  [keyword, kind]: Choice,
  within: readonly Step[],
): Shape | undefined {
  const branches = schema.takeOf(keyword, 'array');
  if (branches?.items.length === 0) {
    return schema.invalid(branches, 'a choice has at least one branch');
  }
  // Where every branch is refused there is no shape here, and each refusal is already given.
  if (branches !== undefined && within.length > 0) {
    schema.cameFrom(branches, ...within);
  }
  const of = atLeastOne(
    branches?.items.flatMap(
      (node, index) => schema.inner(node, ...within, { step: 'branch', index }) ?? [],
    ) ?? [],
  );
  return of && { kind, of };
}

/** What the schema says of a value besides its choice, where it states a type. */
function readBeside(schema: Keywords, within: readonly Step[]): Shape | undefined {
  const type = schema.peek('type');
  if (type === undefined) {
    return undefined;
  }
  if (type.kind === 'string' && type.value === 'object') {
    if (within.length > 0) {
      schema.cameFrom(schema.node, ...within);
    }
    return readObject(schema, ...within);
  }
  schema.take('type');
  return schema.unbuilt(type, 'a type beside a choice', 'the reader reads only `object` here');
}

/**
 * A schema with `anyOf` or `oneOf`. Keywords that stand side by side must all hold, so a
 * schema that says more than its choice is all of what it says.
 */
export function readChoice(schema: Keywords): Shape | undefined {
  const stated = ['type', ...CHOICES.map(([keyword]) => keyword)].filter(
    (keyword) => schema.peek(keyword) !== undefined,
  );
  // Where it says one thing alone, that is the shape itself and no branch of it.
  const within = (keyword: string): readonly Step[] =>
    stated.length === 1 ? [] : [{ step: 'branch', index: stated.indexOf(keyword) }];
  const said = [
    readBeside(schema, within('type')),
    ...CHOICES.map((choice) => readBranches(schema, choice, within(choice[0]))),
  ].filter((shape) => shape !== undefined);
  const of = atLeastOne(said);
  return of === undefined || of.length === 1 ? of?.[0] : { kind: 'all', of };
}
