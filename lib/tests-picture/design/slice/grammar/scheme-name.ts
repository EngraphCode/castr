/**
 * The name of an HTTP authentication scheme, such as `bearer`. Its letters, which are those
 * of ASCII, have no case (RFC 9110, section 11.1), and it is held in small ones.
 */

const CAPITAL_A = 65;
const CAPITAL_Z = 90;
const TO_SMALL = 32;

/** The one form of a scheme's name, whatever the case its source writes it in. */
export function schemeName(text: string): string {
  let name = '';
  for (const character of text) {
    const code = character.charCodeAt(0);
    name +=
      code >= CAPITAL_A && code <= CAPITAL_Z ? String.fromCharCode(code + TO_SMALL) : character;
  }
  return name;
}
