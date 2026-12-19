/**
 * Whether a named type would be written in terms of itself with no object between.
 *
 * The compiler puts off what stands inside an object, so a tree of objects may name its
 * own type. A list of itself may not, and nor may a choice or a bare reference.
 */

import type { DefinitionId, Shape } from '../../../model.js';
import { definitionAt } from '../../../root.js';
import type { Defined, Root } from '../../../root.js';

/** The definitions a shape's type names outside any object. */
function namedOutsideObjects(shape: Shape): readonly DefinitionId[] {
  switch (shape.kind) {
    case 'reference':
    case 'reference-in-scope': {
      const { target } = shape.edge;
      return target.state === 'resolved' ? [target.to] : [];
    }
    case 'by-kind': {
      const { array } = shape.kinds;
      const items = array === undefined || array === 'any' ? [] : [...(array.positions ?? [])];
      const after = typeof array === 'object' && array.after !== 'unstated' ? [array.after] : [];
      return [...items, ...after].flatMap(namedOutsideObjects);
    }
    case 'all':
    case 'some':
    case 'one':
    case 'first':
      return shape.of.flatMap(namedOutsideObjects);
    case 'when':
      return [shape.test, shape.then, shape.otherwise].flatMap((branch) =>
        branch === undefined ? [] : namedOutsideObjects(branch),
      );
    case 'rest-of':
      return namedOutsideObjects(shape.over);
    case 'not':
    case 'absent-becomes':
    case 'said':
      return namedOutsideObjects(shape.of);
    case 'every':
    case 'none':
    case 'values':
      return [];
  }
}

export function isInItsOwnTerms(root: Root, definition: Defined<'shape'>): boolean {
  const met = new Set<Defined<'shape'>>();
  const reach = (from: Defined<'shape'>): void => {
    for (const id of namedOutsideObjects(from.is)) {
      const next = definitionAt(root, 'shape', id);
      if (next !== undefined && !met.has(next)) {
        met.add(next);
        reach(next);
      }
    }
  };
  reach(definition);
  return met.has(definition);
}
