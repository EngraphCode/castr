/**
 * How a writer refuses. A writer holds a value of the model and no source text, so it says
 * which definition it was writing and the steps within it.
 */

import type { DefinitionId, Step } from '../../model.js';
import { nothingElse } from '../../nothing-else.js';
import type { Nothing } from '../../nothing-else.js';
import type { Result } from '../read/source.js';

export interface WriterRefusal {
  readonly kind: 'NOT-YET-BUILT' | 'UNEXPRESSIBLE';
  readonly capability: string;
  readonly at: { readonly definition: DefinitionId; readonly steps: readonly Step[] };
  readonly why: string;
}

/** Where in the model a writer is: a definition, and the steps within it. */
export type ModelPlace = WriterRefusal['at'];

/** What a writer made, or every reason it made nothing. */
export type Written<T> = Result<T, readonly [WriterRefusal, ...WriterRefusal[]]>;

export function within(at: ModelPlace, ...steps: readonly Step[]): ModelPlace {
  return { definition: at.definition, steps: [...at.steps, ...steps] };
}

/** The refusal of what Castr has not built a writing of. */
export function notYetBuilt(at: ModelPlace, capability: string, why: string): Written<never> {
  return { ok: false, error: [{ kind: 'NOT-YET-BUILT', capability, at, why }] };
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
export function unexpressible(at: ModelPlace, capability: string, why: string): Written<never> {
  return { ok: false, error: [{ kind: 'UNEXPRESSIBLE', capability, at, why }] };
}

/**
 * Every result's value, or every refusal among them. One refusal met by two routes, such
 * as that of a definition used twice, is given once.
 */
export function allOf<T>(results: readonly Written<T>[]): Written<readonly T[]> {
  const values: T[] = [];
  const refusals = new Set<WriterRefusal>();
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

export function mapped<T, U>(result: Written<T>, change: (value: T) => U): Written<U> {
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
