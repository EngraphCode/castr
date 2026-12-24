/**
 * A regular expression.
 */

/**
 * A regular expression. Its source is text in a grammar this model does not parse: the
 * dialect says which grammar, and the flags are data.
 *
 * A text is tested from its start. So `y` says that the match begins there, and `g` and `d`, which
 * change only what is found after or beside it, say nothing and are not held.
 */
export interface Pattern {
  readonly dialect: 'ecma-262';
  readonly source: string;
  readonly flags: readonly ('i' | 'm' | 's' | 'u' | 'v' | 'y')[];
}
