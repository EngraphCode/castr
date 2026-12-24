/**
 * What a shape refers to, and what that refers to, in an order in which each thing stands
 * after what it needs. Nothing here calls itself, so no chain of references is too long.
 */

import type { ByKind, DefinitionId, Shape } from '../model.js';

/** The shapes held by what is said of arrays and objects, in the order writers take them. */
function inKinds({ array, object }: ByKind): readonly (Shape | undefined)[] {
  const ofArray =
    array === undefined || array === 'any'
      ? []
      : [
          ...(array.positions ?? []),
          array.after === 'unstated' ? undefined : array.after,
          array.contains?.shape,
        ];
  const ofObject =
    object === undefined || object === 'any'
      ? []
      : [
          ...[...(object.fields?.values() ?? [])].map(({ shape }) => shape),
          ...(object.patterns ?? []).map((one) => ('keys' in one ? one.keys : undefined)),
          ...(object.patterns ?? []).map(({ shape }) => shape),
          object.names,
          typeof object.rest === 'object' ? object.rest : undefined,
        ];
  return [...ofArray, ...ofObject];
}

/** The shapes a shape is made of. */
function partsOf(shape: Shape): readonly (Shape | undefined)[] {
  switch (shape.kind) {
    case 'every':
    case 'none':
    case 'values':
    case 'reference':
    case 'reference-in-scope':
      return [];
    case 'by-kind':
      return inKinds(shape.kinds);
    case 'all':
    case 'some':
    case 'one':
    case 'first':
      return shape.of;
    case 'by-key':
      return shape.branches.map((branch) => branch.shape);
    case 'template':
      return shape.pieces.map((piece) => (piece.piece === 'value' ? piece.shape : undefined));
    case 'tested':
      return [shape.of, shape.by];
    case 'said':
      return [shape.said.content?.media?.shape, shape.of];
    case 'not':
    case 'absent-becomes':
      return [shape.of];
    case 'when':
      return [shape.test, shape.then, shape.otherwise];
    case 'rest-of':
      return [shape.over, shape.keys === 'dropped' ? undefined : shape.keys, shape.items];
  }
}

/**
 * Every definition a shape refers to, in the order its references stand. A discriminator
 * names schemas too, and is not looked at: nothing needs those to say what is accepted.
 */
export function referredToBy(whole: Shape): readonly DefinitionId[] {
  const found: DefinitionId[] = [];
  const left: Shape[] = [whole];
  for (let shape = left.pop(); shape !== undefined; shape = left.pop()) {
    if (
      (shape.kind === 'reference' || shape.kind === 'reference-in-scope') &&
      shape.edge.target.state === 'resolved'
    ) {
      found.push(shape.edge.target.to);
    }
    for (const part of [...partsOf(shape)].reverse()) {
      if (part !== undefined) {
        left.push(part);
      }
    }
  }
  return found;
}

/** A thing on the way, and those it needs that are still to be looked at. */
interface Opened<T> {
  readonly one: T;
  readonly left: Iterator<T, undefined>;
}

/**
 * Everything a thing needs, and all that needs, each once and after what it needs itself.
 * The thing is not among them, and nor is what is done already or what only that needs. Of
 * things that need each other, one stands before what it needs.
 */
export function allBefore<T extends object>(
  first: T,
  needs: (one: T) => readonly T[],
  isDone: (one: T) => boolean,
): readonly T[] {
  const order: T[] = [];
  const met = new Set([first]);
  const around: Opened<T>[] = [];
  let here: Opened<T> = { one: first, left: needs(first).values() };
  for (;;) {
    const next = here.left.next().value;
    if (next === undefined) {
      const outer = around.pop();
      if (outer === undefined) {
        return order;
      }
      order.push(here.one);
      here = outer;
    } else if (!met.has(next) && !isDone(next)) {
      met.add(next);
      around.push(here);
      here = { one: next, left: needs(next).values() };
    }
  }
}
