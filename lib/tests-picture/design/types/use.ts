/**
 * A use of a part.
 */

import type { HavingOne } from './at-least-one.js';
import type { EdgeTo } from './edge.js';
import type { Kind } from './kind.js';
import type { Words } from './words.js';

/**
 * The kinds of part that words at a use can replace words of, and those words. A summary given
 * where the part itself can have none has no effect, and any other kind is used without words:
 * what is said beside a reference to a path's item is an item of its own, with a `from`.
 */
type WordsAtUse = Readonly<
  Record<'response' | 'example', Words> &
    Record<'parameter' | 'header' | 'body' | 'follow' | 'scheme', Pick<Words, 'description'>>
>;

/**
 * The kinds of part whose words a use can replace, so that a use of one, filed under a name,
 * is more than another name for it.
 */
export type Reusable = keyof WordsAtUse;

/** A use of a part of one kind: an edge to it, and words in place of the part's own. */
export interface Use<K extends Kind> {
  readonly edge: EdgeTo<K>;
  readonly instead?: K extends Reusable ? HavingOne<WordsAtUse[K]> : never;
}

/** Uses of parts of one kind, by the names a description gives them. */
export type UsesByName<K extends Kind> = ReadonlyMap<string, Use<K>>;
