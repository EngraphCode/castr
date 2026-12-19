/**
 * A regular expression.
 */

/**
 * A regular expression. Its source is text in a grammar this model does not parse: the
 * dialect says which grammar, and the flags are data.
 */
export interface Pattern {
  readonly dialect: 'ecma-262';
  readonly source: string;
  readonly flags: readonly ('i' | 'm' | 's' | 'u' | 'v')[];
}
