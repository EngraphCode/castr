/**
 * The pieces of a templated address.
 */

/** A piece of a templated address: text as it stands, or a named variable. */
export type TemplatePart =
  | { readonly part: 'text'; readonly text: string }
  | { readonly part: 'variable'; readonly name: string };
