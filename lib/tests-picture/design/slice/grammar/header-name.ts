/**
 * The grammar of a header's name, as far as one is told from another: its letters, which
 * are those of ASCII, have no case (RFC 9110, section 5.1). A name is held as its source
 * writes it and is never rewritten; two are compared here.
 */

const CAPITAL_A = 65;
const CAPITAL_Z = 90;
const TO_SMALL = 32;

/** A character's code, that of a capital letter being that of its small one. */
function codeAt(name: string, at: number): number {
  const code = name.charCodeAt(at);
  return code >= CAPITAL_A && code <= CAPITAL_Z ? code + TO_SMALL : code;
}

export function isSameHeader(one: string, other: string): boolean {
  if (one.length !== other.length) {
    return false;
  }
  for (let at = 0; at < one.length; at += 1) {
    if (codeAt(one, at) !== codeAt(other, at)) {
      return false;
    }
  }
  return true;
}
