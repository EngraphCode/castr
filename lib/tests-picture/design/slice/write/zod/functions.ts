/**
 * Whether the Zod schema of a shape may take a function. No value of JSON is one, so no shape
 * says it. It is asked for a key that an object may have by inheritance alone.
 */

import type { Shape } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { resolvedIn } from '../../../shapes.js';
import type { Look } from '../../look.js';

/** Yes, unless it is certain that it takes none. `met` are the shapes it is being asked of. */
export function mayTakeFunction(
  shape: Shape,
  look: Look,
  met: ReadonlySet<Shape> = new Set(),
): boolean {
  const asked = (inner: Shape): boolean =>
    !met.has(inner) && mayTakeFunction(inner, look, new Set([...met, shape]));
  switch (shape.kind) {
    case 'every':
    case 'not':
    case 'when':
    case 'rest-of':
    case 'reference-in-scope':
      return true;
    case 'none':
    case 'by-kind':
    case 'values':
    case 'by-key':
    case 'template':
      return false;
    case 'all':
      return shape.of.every(asked);
    case 'some':
    case 'one':
    case 'first':
      return shape.of.some(asked);
    case 'said':
    case 'absent-becomes':
    case 'tested':
      return asked(shape.of);
    case 'reference': {
      const { target, ...left } = shape.edge;
      nothingElse(left);
      const to = resolvedIn(target);
      const found = to && look(to);
      return found === undefined || asked(found);
    }
  }
}
