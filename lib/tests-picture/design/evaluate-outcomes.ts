/**
 * What applying a shape to a value answers, and how the answers of several shapes are joined.
 */

import type { JsonValue } from '../refusals/judge.js';

import { joinedValues } from './evaluate-values.js';
import type { DefinitionId } from './model.js';
import type { Saying } from './shapes.js';

/** A value, or the absence of one at a key, a position or the top. */
export type Given =
  { readonly present: true; readonly value: JsonValue } | { readonly present: false };

/** Something said of a place of a value, by a shape that was applied there and accepted it. */
export interface Heard {
  readonly said: Saying['said'];
  /** The definitions the references followed on the way led to. None is beside the entry. */
  readonly through: readonly DefinitionId[];
}

/** What the shapes applied at one place of a value accounted for, and what they say of it. */
export interface Notes {
  /** The words nearest the entry first. What a shape that refused says is not here. */
  readonly heard: readonly Heard[];
  readonly keys: ReadonlySet<string>;
  readonly items: ReadonlySet<number>;
  /** Whether an object part in a describing position accepted the value here. */
  readonly described: boolean;
  readonly below: ReadonlyMap<string | number, Notes>;
}

export type Outcome =
  | { readonly accepted: true; readonly notes: Notes; readonly produced: Given }
  | { readonly accepted: false };

/**
 * The keys that a side of a Zod intersection refuses only because it does not know them. The
 * side takes the value but for them, and the intersection asks whether another side takes them.
 */
export interface Unknown {
  readonly keys: ReadonlySet<string>;
  /** Whether Zod stops at them, and so does no check after: at a key of a record's own schema. */
  readonly stops: boolean;
}

export interface Accepted {
  readonly accepted: true;
  readonly notes: Notes;
  readonly produced: Given;
  /** Only where `together` was asked for. */
  readonly unknown?: Unknown;
}

/**
 * A refusal is `near` where nothing but a check refused, or an unknown key: Zod goes on after
 * those. A union that takes nothing answers as its one near option does, if there is one.
 */
export type Applied = Accepted | { readonly accepted: false; readonly near: boolean };

export const REFUSED = { accepted: false, near: false } as const;
export const NEARLY = { accepted: false, near: true } as const;
export const NOTHING: Notes = {
  heard: [],
  keys: new Set(),
  items: new Set(),
  described: false,
  below: new Map(),
};
export const ABSENT: Given = { present: false };

export function accept(produced: Given, notes: Notes = NOTHING): Accepted {
  return { accepted: true, notes, produced };
}

export function merge(a: Notes, b: Notes): Notes {
  const below = new Map(a.below);
  for (const [at, notes] of b.below) {
    const already = below.get(at);
    below.set(at, already === undefined ? notes : merge(already, notes));
  }
  return {
    heard: [...a.heard, ...b.heard],
    keys: new Set([...a.keys, ...b.keys]),
    items: new Set([...a.items, ...b.items]),
    described: a.described || b.described,
    below,
  };
}

export function refusedFor(refusals: readonly boolean[]): Applied {
  return refusals.every(Boolean) ? NEARLY : REFUSED;
}

/** What two branches produce together; undefined where they cannot agree. */
function both(a: Given, b: Given): Given | undefined {
  if (!a.present || !b.present) {
    return a.present === b.present ? a : undefined;
  }
  const value = joinedValues(a.value, b.value);
  return value === undefined ? undefined : { present: true, value };
}

export const KNOWN: Unknown = { keys: new Set(), stops: false };

/** The keys two sides both refuse. Where one side only lists what it knows, Zod goes on. */
function unknownToBoth(a: Unknown, b: Unknown): Unknown {
  const keys = new Set([...a.keys].filter((key) => b.keys.has(key)));
  return { keys, stops: a.stops && b.stops };
}

/** Two sides as one, or nothing where what they produce cannot agree. */
export function joinedSides(a: Accepted, b: Accepted): Accepted | undefined {
  const produced = both(a.produced, b.produced);
  if (produced === undefined) {
    return undefined;
  }
  const [left, right] = [a.unknown ?? KNOWN, b.unknown ?? KNOWN];
  const unknown = unknownToBoth(left, right);
  const settled = [...left.keys, ...right.keys].filter((key) => !unknown.keys.has(key));
  const notes = merge(merge(a.notes, b.notes), { ...NOTHING, keys: new Set(settled) });
  return { ...accept(produced, notes), unknown };
}

export function isTaken(outcome: Applied): outcome is Accepted {
  return outcome.accepted && (outcome.unknown?.keys.size ?? 0) === 0;
}

/** What a union answers where no option takes the value: as the one option that nearly did. */
export function nearest(outcomes: readonly Applied[]): Applied {
  const [only, ...others] = outcomes.filter((outcome) =>
    outcome.accepted ? outcome.unknown?.stops !== true : outcome.near,
  );
  return only === undefined || others.length > 0 ? REFUSED : only;
}
