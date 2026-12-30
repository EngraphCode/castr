/**
 * Where a value stands in the text it was read from.
 */

/** The decoded reference tokens of a JSON Pointer. None is the root. */
export type Steps = readonly string[];

/**
 * Where a value stands: its pointer, and its line and column counted from 1, the column in
 * UTF-16 units. A value starts at its first character, an opening quote included; the text
 * of a YAML block scalar starts after its header.
 */
export interface Place {
  readonly steps: Steps;
  readonly where: { readonly line: number; readonly column: number } | 'given as a value';
}
