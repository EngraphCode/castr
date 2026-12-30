/**
 * What a document defines at each place, by its kind.
 */

import type { Alias } from './alias.js';
import type { DefinitionId } from './identity.js';
import type { Kind } from './kind.js';
import type { Part } from './part.js';
import type { Shape } from './shape.js';
import type { Reusable, Use } from './use.js';

/** What is held of each kind of thing. */
type Held = Readonly<Record<'shape', Shape>> & { readonly [P in Part as P['part']]: P['is'] };

/** An operation and a tag have one name, which is said in what they are. */
type AliasOf<K extends Kind> = K extends 'operation' | 'tag'
  ? never
  : K extends 'shape'
    ? Alias
    : Extract<Alias, { readonly kind: 'component' }>;

/**
 * One thing a document defines, by where it is. `Defined<'parameter'>['is']` names what is
 * held of a parameter, and so for each kind.
 */
export interface Defined<K extends Kind> {
  readonly id: DefinitionId;
  /** Other names its sources gave it; each resolves to this one definition. */
  readonly aliases: readonly AliasOf<K>[];
  readonly is: Held[K];
  /** Which of `is` and `uses` is there tells a thing from a use of one. It is never both. */
  readonly uses?: never;
}

/**
 * A use of a part that stands where a part is defined, with words of its own. Whatever uses
 * it has the part, by these words: they are its own, and the part's stay as they are.
 */
export interface Reused<K extends Kind> {
  readonly id: DefinitionId;
  readonly aliases: readonly AliasOf<K>[];
  readonly uses: Use<K>;
  readonly is?: never;
}

/** What is defined at one place: a thing, or a use of one where its kind has such uses. */
export type Filed<K extends Kind> = Defined<K> | (K extends Reusable ? Reused<K> : never);

/**
 * A list for each kind, empty where a document defines none. It is a list because an
 * identity is a value and not a key: `definitionAt` finds one by what it says.
 */
export type Definitions = { readonly [K in Kind]: readonly Filed<K>[] };
