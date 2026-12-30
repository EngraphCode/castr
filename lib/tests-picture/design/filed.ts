/**
 * Finds what a document defines: what is at a place, and the part a use leads to.
 */

import type { Use } from './boundary.js';
import type { DefinitionId } from './model.js';
import { nothingElse } from './nothing-else.js';
import { positionsOf } from './positions.js';
import { resolvedIn } from './shapes.js';
import type { Defined, Definitions, Filed, Reused } from './types/filed.js';
import type { Kind } from './types/kind.js';
import type { Words } from './types/words.js';

/** Whether what is defined is the thing itself, and not a use of another. */
export function isPart<K extends Kind>(one: Defined<K> | Reused<K>): one is Defined<K> {
  return 'is' in one;
}

/** The things themselves among what is defined, with no use of one. */
export function partsOf<K extends Kind>(
  filed: readonly (Defined<K> | Reused<K>)[],
): readonly Defined<K>[] {
  return filed.filter(isPart);
}

/**
 * What is defined at one place: nothing where the document holds nothing there, and otherwise
 * a thing, or a use of one, which `isPart` tells apart.
 */
export function definitionAt<K extends Kind>(
  { definitions }: { readonly definitions: Definitions },
  kind: K,
  id: DefinitionId,
): Filed<K> | undefined {
  const held: readonly Filed<K>[] = definitions[kind];
  const [first] = positionsOf(held, id);
  return first === undefined ? undefined : held[first];
}

/** What a thing is by the words of a use, each of which is in place of its own. */
export function inTheseWords<T extends object>(is: T, instead: Partial<Words> | undefined): T {
  return instead === undefined ? is : { ...is, ...instead };
}

/** The part a use leads to, and what it is by the words of the use. */
interface Reached<K extends Kind> {
  /** The part as it is filed, in its own words. */
  readonly part: Defined<K>;
  readonly is: Defined<K>['is'];
}

/**
 * The part a use leads to, by way of any uses filed on the way, with the words of each of them
 * applied, those of the use itself last. None where there is no such part: the document does
 * not hold it, or the uses come back to one of themselves.
 */
export function reachedBy<K extends Kind>(
  document: { readonly definitions: Definitions },
  use: Use<K>,
): Reached<K> | undefined {
  const words: Use<K>['instead'][] = [];
  const met = new Set<Use<K>>();
  let next: Use<K> | undefined = use;
  while (next !== undefined && !met.has(next)) {
    met.add(next);
    const { edge, instead, ...unused }: Use<K> = next;
    const { kind, target, ...left }: Use<K>['edge'] = edge;
    nothingElse(unused);
    nothingElse(left);
    words.push(instead);
    const to = resolvedIn(target);
    const found: Defined<K> | Reused<K> | undefined = to && definitionAt(document, kind, to);
    if (found !== undefined && isPart(found)) {
      return { part: found, is: words.reduceRight(inTheseWords, found.is) };
    }
    next = found?.uses;
  }
  return undefined;
}
