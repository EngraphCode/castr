/**
 * How a writer refuses. A writer holds a value of the model and no source text, so it says
 * which definition it was writing and the steps within it.
 */

import { DOCUMENT } from '../../build.js';
import type { DefinitionId, Step } from '../../model.js';
import { nothingElse } from '../../nothing-else.js';
import type { Nothing } from '../../nothing-else.js';
import type { AtLeastOne } from '../../types/at-least-one.js';
import type { Result } from '../result.js';
import type { Because, RefusalOf } from '../refusal.js';

/** Where in the model a thing is: a definition, and the steps within it. */
export interface ModelPlace {
  readonly definition: DefinitionId;
  readonly steps: readonly Step[];
}

/** The place of what is of the document as a whole, or of nothing it holds. */
export const THE_DOCUMENT: ModelPlace = {
  definition: { resource: DOCUMENT, place: [] },
  steps: [],
};

export type WriterRefusal = RefusalOf<
  'write',
  'NOT-YET-BUILT' | 'UNEXPRESSIBLE',
  ModelPlace,
  Because<string>
>;

/** What a writer made, or every reason it made nothing. */
export type Written<T> = Result<T, AtLeastOne<WriterRefusal>>;

export function within(at: ModelPlace, ...steps: readonly Step[]): ModelPlace {
  return { definition: at.definition, steps: [...at.steps, ...steps] };
}

/** The refusal of what Castr has not built a writing of. */
export function notYetBuilt(at: ModelPlace, of: string, because: string): Written<never> {
  const why = { of, because };
  return { ok: false, error: [{ stage: 'write', kind: 'NOT-YET-BUILT', at, why }] };
}

/** The same, of a whole shape. Its writer takes every field by name, and gives what is left. */
export function unbuiltShape(
  left: Nothing,
  at: ModelPlace,
  capability: string,
  why: string,
): Written<never> {
  nothingElse(left);
  return notYetBuilt(at, capability, why);
}

/** The refusal of what the format written cannot say. */
export function unexpressible(at: ModelPlace, of: string, because: string): Written<never> {
  const why = { of, because };
  return { ok: false, error: [{ stage: 'write', kind: 'UNEXPRESSIBLE', at, why }] };
}

/**
 * Every result's value, or every refusal among them. One refusal met by two routes, such
 * as that of a definition used twice, is given once.
 */
export function allOf<T, E = WriterRefusal>(
  results: readonly Result<T, AtLeastOne<E>>[],
): Result<readonly T[], AtLeastOne<E>> {
  const values: T[] = [];
  const refusals = new Set<E>();
  for (const result of results) {
    if (result.ok) {
      values.push(result.value);
    } else {
      result.error.forEach((refusal) => refusals.add(refusal));
    }
  }
  const [first, ...rest] = refusals;
  return first === undefined ? { ok: true, value: values } : { ok: false, error: [first, ...rest] };
}

export function mapped<T, U, E = AtLeastOne<WriterRefusal>>(
  result: Result<T, E>,
  change: (value: T) => U,
): Result<U, E> {
  return result.ok ? { ok: true, value: change(result.value) } : result;
}

/** One value made of two results, or the refusals of both. */
export function joined<A, B, T>(a: Written<A>, b: Written<B>, join: (a: A, b: B) => T): Written<T> {
  if (a.ok) {
    return mapped(b, (value) => join(a.value, value));
  }
  return b.ok ? a : { ok: false, error: [...a.error, ...b.error] };
}

/**
 * A refusal for each field of a part that is stated and that its writer does not write. A
 * writer takes every field by its name, and gives those it refuses and then what is left,
 * which is nothing: a field added to the model does not compile until its writer names it.
 */
export function refuseOthers(
  at: ModelPlace,
  part: string,
  others: object,
  left: Nothing,
): Written<never>[] {
  return Object.entries({ ...others, ...left })
    .filter(([, stated]) => stated !== undefined)
    .map(([field]) => notYetBuilt(at, part, field));
}
