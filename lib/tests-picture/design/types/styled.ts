/**
 * How a value becomes text.
 */

/**
 * How a value becomes text in an address, a header or a cookie: a style of RFC 6570 as
 * the formats extend it, with its two switches. All three are always present: a reader
 * fills what its source left unsaid and the record says it was unsaid.
 */
export interface Styled {
  readonly style:
    | 'matrix'
    | 'label'
    | 'simple'
    | 'form'
    | 'spaceDelimited'
    | 'pipeDelimited'
    | 'deepObject'
    | 'cookie';
  readonly explode: boolean;
  readonly reserved: boolean;
}
