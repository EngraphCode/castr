/** Where the lines of a text start. */

const LINE_FEED = '\n';
const CARRIAGE_RETURN = '\r';

/** The offset each line starts at. LF, CRLF and CR each end a line, as YAML 1.2 has it. */
export function lineStarts(text: string): readonly number[] {
  const starts = [0];
  for (let at = 0; at < text.length; at += 1) {
    const ends =
      text[at] === LINE_FEED || (text[at] === CARRIAGE_RETURN && text[at + 1] !== LINE_FEED);
    if (ends) {
      starts.push(at + 1);
    }
  }
  return starts;
}
