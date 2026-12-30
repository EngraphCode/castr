/**
 * What becomes of each thing a description says of a part, in a module that writes some of
 * it and not the rest. Each module has a table of its own, with a fate for every field.
 */

import type { Defined, Kind } from '../../root.js';
import { notYetBuilt } from './refusal.js';
import type { ModelPlace, Written } from './refusal.js';

/**
 * - `written`: the module holds it;
 * - `left out`: the module is right without it, and the table says why where it is not plain;
 * - `not yet built`: refused where it stands.
 */
type Fate = 'written' | 'left out' | 'not yet built';

/** A fate for everything that can be said, so that an addition to the model is decided here. */
export type Fates<Part> = { readonly [Field in keyof Part]-?: Fate };

/** The table of each of these kinds of part. */
export type FatesByKind<K extends Kind> = { readonly [P in K]: Fates<Defined<P>['is']> };

/** Whether a description says anything here: an empty list says as much as none. */
function isSaid(value: unknown): boolean {
  if (value instanceof Map) {
    return value.size > 0;
  }
  return value !== undefined && value !== false && !(Array.isArray(value) && value.length === 0);
}

/** A refusal for each thing said of a part that its module does not write yet. */
export function refusedFacts(
  what: string,
  is: object,
  fates: Readonly<Record<string, Fate>>,
  at: ModelPlace,
): Written<never>[] {
  const said = new Map<string, unknown>(Object.entries(is));
  return Object.entries(fates)
    .filter(([field, fate]) => fate === 'not yet built' && isSaid(said.get(field)))
    .map(([field]) => notYetBuilt(at, what, field));
}
