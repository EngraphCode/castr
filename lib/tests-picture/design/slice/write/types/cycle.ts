/**
 * The named types the compiler cannot work out: those written in terms of themselves with
 * no object between, and those that go too far through others with none between.
 *
 * The compiler puts off what stands inside an object, so a tree of objects may name its
 * own type, and a chain of them may be of any length. A list, a choice or a bare reference
 * is worked out at once, with whatever it names.
 */

import type { ArrayPart, DefinitionId, Shape } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { resolvedIn } from '../../../shapes.js';
import { definitionAt } from '../../../root.js';
import type { Defined, Root } from '../../../root.js';
import { allBefore } from '../../referred.js';

/**
 * The levels a type may go through, each a reference, a list or a choice. The compiler
 * calls itself for each: it stands to about 600 bare references on Node's own stack, and
 * to about 225 on half of it.
 */
const FURTHEST = 200;

/** A thing a type names outside any object, and the levels from the type to it. */
interface Named<T> {
  readonly to: T;
  readonly levels: number;
}

/** The definitions a shape's type names outside any object. */
function namedOutsideObjects(shape: Shape, levels = 1): readonly Named<DefinitionId>[] {
  const inside = (one: Shape): readonly Named<DefinitionId>[] =>
    namedOutsideObjects(one, levels + 1);
  switch (shape.kind) {
    case 'reference':
    case 'reference-in-scope': {
      const to = resolvedIn(shape.edge.target);
      return to === undefined ? [] : [{ to, levels }];
    }
    case 'by-kind': {
      const { array } = shape.kinds;
      return array === undefined || array === 'any' ? [] : itemsOf(array).flatMap(inside);
    }
    case 'all':
    case 'some':
    case 'one':
    case 'first':
      return shape.of.flatMap(inside);
    case 'by-key':
      return shape.branches.flatMap((branch) => inside(branch.shape));
    case 'template':
      return shape.pieces.flatMap((piece) => (piece.piece === 'value' ? inside(piece.shape) : []));
    case 'when':
      return [shape.test, shape.then, shape.otherwise].flatMap((branch) =>
        branch === undefined ? [] : inside(branch),
      );
    case 'rest-of':
      return inside(shape.over);
    case 'not':
    case 'absent-becomes':
    case 'said':
    case 'tested':
      return inside(shape.of);
    case 'every':
    case 'none':
    case 'values':
      return [];
  }
}

/** The shapes of the items of a list. What only counts items is in no type. */
function itemsOf(part: ArrayPart): readonly Shape[] {
  const { positions, after, contains: _c, length: _l, distinct: _d, ...left } = part;
  nothingElse(left);
  return [...(positions ?? []), ...(after === 'unstated' ? [] : [after])];
}

type Definition = Defined<'shape'>;
type Names = ReadonlyMap<Definition, readonly Named<Definition>[]>;

/** Why each definition has no type, where it has none. */
export function withNoType(root: Root): ReadonlyMap<Definition, string> {
  const { shape } = root.definitions;
  const names: Names = new Map(
    shape.map((one) => [
      one,
      namedOutsideObjects(one.is).flatMap(({ to, levels }) => {
        const found = definitionAt(root, 'shape', to);
        return found === undefined ? [] : [{ to: found, levels }];
      }),
    ]),
  );
  return new Map([
    ...tooFar(names).map((one) => [one, 'it goes too far with no object between'] as const),
    ...shape
      .filter((one) => leadsToItself(names, one))
      .map((one) => [one, 'it holds itself with no object between'] as const),
  ]);
}

function namedBy(names: Names, definition: Definition): readonly Definition[] {
  return (names.get(definition) ?? []).map(({ to }) => to);
}

function leadsToItself(names: Names, definition: Definition): boolean {
  const met = new Set(namedBy(names, definition));
  // What is added to a set while it is gone through is met too.
  for (const one of met) {
    namedBy(names, one).forEach((next) => met.add(next));
  }
  return met.has(definition);
}

/** Each definition at which a type has gone too far. From there the count begins again. */
function tooFar(names: Names): readonly Definition[] {
  const furthest = new Map<Definition, number>();
  const found: Definition[] = [];
  const measure = (definition: Definition): void => {
    const levels = (names.get(definition) ?? []).reduce(
      (most, one) => Math.max(most, one.levels + (furthest.get(one.to) ?? 0)),
      0,
    );
    furthest.set(definition, levels > FURTHEST ? 0 : levels);
    if (levels > FURTHEST) {
      found.push(definition);
    }
  };
  for (const definition of names.keys()) {
    if (!furthest.has(definition)) {
      const before = (one: Definition): readonly Definition[] => namedBy(names, one);
      allBefore(definition, before, (one) => furthest.has(one)).forEach(measure);
      measure(definition);
    }
  }
  return found;
}
