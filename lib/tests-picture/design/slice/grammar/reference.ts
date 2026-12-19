/**
 * The grammar of a reference, written: the one place that prints one.
 *
 * A reference is a JSON Pointer (RFC 6901) as the fragment of a URI (RFC 3986), and
 * `read/pointer.ts` reads the pointer back to the same steps. A name is data until here.
 * Its two characters that mean something to a pointer are escaped, and then each that a
 * fragment cannot hold. One that a fragment can hold is left as it is.
 */

/** Where a document holds the schemas it names, and the name of one. */
export type NamedSteps = readonly ['$defs', string] | readonly ['components', 'schemas', string];

const ESCAPES: ReadonlyMap<string, string> = new Map([
  ['~', '~0'],
  ['/', '~1'],
]);

/** The characters a fragment can hold and `encodeURIComponent` would escape. */
const HELD: ReadonlySet<string> = new Set(['$', '&', '+', ',', ';', '=', ':', '@', '?']);

/** A character of a step, or nothing where it is half of one, which no URI can say. */
function printCharacter(character: string): string | undefined {
  const point = character.codePointAt(0) ?? 0;
  if (point >= 0xd800 && point <= 0xdfff) {
    return undefined;
  }
  return (
    ESCAPES.get(character) ?? (HELD.has(character) ? character : encodeURIComponent(character))
  );
}

/** The reference to a schema of this document, by the steps that lead to it. */
export function printReference(steps: NamedSteps): string | undefined {
  let text = '#';
  for (const step of steps) {
    text += '/';
    for (const character of step) {
      const printed = printCharacter(character);
      if (printed === undefined) {
        return undefined;
      }
      text += printed;
    }
  }
  return text;
}
