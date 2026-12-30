/**
 * Content that is bytes and no text.
 *
 * OpenAPI 3.2.1, "Binary Streams": "For unencoded binary data, the length is the number of
 * octets." So the length a shape gives of strings is counted by what is measured: a string in
 * code points, and content sent as bytes in octets. One shape may be used for both, and the
 * model holds it once. That content is bytes is said by its media type.
 */

import type { Definitions } from './root.js';
import type { DefinitionId, MediaRange, Shape, StringPart } from './model.js';
import { positionsOf } from './positions.js';

/**
 * "Any binary media type, including `application/octet-stream`, is sufficient to indicate
 * binary content." The two the text names are here. Of any other type nothing is known.
 */
export function isOfBytes({ type, subtype }: MediaRange): boolean {
  return (
    (type === 'application' && subtype === 'octet-stream') ||
    (type === 'image' && subtype === 'png')
  );
}

type Answer = 'accepted' | 'refused' | 'not said';

function byLength({ length, patterns, format }: StringPart, octets: bigint): Answer {
  if (patterns !== undefined || format !== undefined) {
    return 'not said';
  }
  const { least, most } = length ?? {};
  const inside = (least === undefined || octets >= least) && (most === undefined || octets <= most);
  return inside ? 'accepted' : 'refused';
}

/** The answer of several shapes that each must accept. */
function together(answers: readonly Answer[]): Answer {
  if (answers.includes('refused')) {
    return 'refused';
  }
  return answers.includes('not said') ? 'not said' : 'accepted';
}

/**
 * Whether a shape accepts so many bytes. Only what holds of any value is followed: "by
 * following only `$ref` and `allOf`" ("Non-JSON Data"). Raw bytes are "outside of `type`", so
 * of a shape that names the kinds it accepts, as of any other, it is not said.
 */
export function acceptsBytes(
  shapes: Definitions['shape'],
  shape: Shape,
  octets: bigint,
  met: readonly DefinitionId[] = [],
): Answer {
  switch (shape.kind) {
    case 'every':
      return 'accepted';
    case 'none':
      return 'refused';
    case 'said':
      return acceptsBytes(shapes, shape.of, octets, met);
    case 'all':
      return together(shape.of.map((one) => acceptsBytes(shapes, one, octets, met)));
    case 'reference': {
      const { target } = shape.edge;
      if (target.state !== 'resolved') {
        return 'not said';
      }
      const [first] = positionsOf(shapes, target.to);
      const found = first === undefined ? undefined : shapes[first];
      // A shape that is itself, through any number of references, adds nothing to what it says.
      if (found !== undefined && met.includes(found.id)) {
        return 'accepted';
      }
      return found === undefined
        ? 'not said'
        : acceptsBytes(shapes, found.is, octets, [...met, found.id]);
    }
    case 'by-kind': {
      const { null: none, boolean, number, string, array, object } = shape.kinds;
      const others = [none, boolean, number, array, object];
      if (string === undefined || others.includes(undefined)) {
        return 'not said';
      }
      return string === 'any' ? 'accepted' : byLength(string, octets);
    }
    case 'values':
    case 'some':
    case 'one':
    case 'first':
    case 'by-key':
    case 'template':
    case 'tested':
    case 'not':
    case 'when':
    case 'reference-in-scope':
    case 'rest-of':
    case 'absent-becomes':
      return 'not said';
  }
}
