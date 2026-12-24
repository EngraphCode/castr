/**
 * Why a place in the prototype's types holds a string, and the grammars more than one place has.
 */

/**
 * The kinds of text in a grammar that the owner chose, on 28 November 2026, to be asked for as
 * exceptions. Text that is none of them is asked for by itself, or is parsed.
 */
export const CLASSES = [
  'an address to follow',
  'a regular expression',
  'a single token',
  'an identifier or a reference as spelt',
] as const;

/**
 * - `text`: words for a person. No grammar.
 * - `data`: a string a document states as a value or a key. Any string is one.
 * - `grammar`: text in a grammar a specification defines, kept as text. The
 *   specification allows that only as an exception its owner approves, so each of these
 *   is a request the amendment must carry, and none is granted. Where the same place holds
 *   data as well, it is listed here and its `doubt` says so.
 */
type Reason =
  | { readonly why: 'text' | 'data'; readonly what: string }
  | {
      readonly why: 'grammar';
      readonly is: (typeof CLASSES)[number] | 'none of the four';
      readonly what: string;
      readonly grammar: string;
      /** Why its owner may not accept it as it is. */
      readonly doubt?: string;
    };

/** The strings one file of types holds. */
export interface Reasons {
  /** Every one of them, by name, with why it is a string. */
  readonly leaves: Readonly<Record<string, Reason>>;
  /** Those kept as text in a grammar, by name: what this file asks its owner to approve. */
  readonly asks: readonly string[];
}

export const ADDRESS =
  'a URI or a URI reference (RFC 3986), kept for a person or a client to follow and never resolved here';

export const HTTP_TOKEN =
  'a token of HTTP (RFC 9110): one piece, compared without regard to case where HTTP says so';

export const ANCHOR = 'an anchor (JSON Schema core 8.2.2): one token, with no parts';

export const COMPONENT_NAME =
  'a component name is limited to letters, digits, `.`, `-` and `_` (OpenAPI 4.7)';

export const SCOPE = 'a scope token of OAuth 2.0 (RFC 6749, section 3.3): one piece, with no parts';
