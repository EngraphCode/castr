/**
 * The record of a document in which a definition holds a copy of a schema it referred to.
 *
 * What the record says of a shape is said of its place in the model. A copy stands at another
 * place, and came from where what it copies did, with the closures Castr supplied there. So
 * the same is said of the copy, and what was said of the reference it replaces is not.
 */

import { isDeepStrictEqual } from 'node:util';

import type { DefinitionId, Step } from '../../model.js';
import type { Root } from '../../root.js';
import type { ModelPlace } from '../write/refusal.js';

/** A reference that a copy replaced, and the definition that was copied. */
interface Copy {
  readonly at: ModelPlace;
  readonly of: { readonly id: DefinitionId };
}

interface InShape {
  readonly in: DefinitionId;
  readonly steps: readonly Step[];
}

/** What is said of the shapes of one definition, and of each copy they now hold in their place. */
function saidWithCopies<One extends InShape>(
  said: readonly One[],
  from: DefinitionId,
  copies: readonly Copy[],
): readonly One[] {
  const here = copies.filter(({ at }) => isDeepStrictEqual(at.definition, from));
  const own = said.filter(
    (one) =>
      isDeepStrictEqual(one.in, from) &&
      !here.some(({ at }) => isDeepStrictEqual(at.steps, one.steps)),
  );
  return [
    ...own,
    ...here.flatMap(({ at, of }) =>
      saidWithCopies(said, of.id, copies).map((one) => ({
        ...one,
        steps: [...at.steps, ...one.steps],
      })),
    ),
  ];
}

/** The record once one definition holds these copies, and copies within them. */
export function recordWithCopies(
  record: Root['record'],
  holder: DefinitionId,
  copies: readonly Copy[],
): Root['record'] {
  if (copies.length === 0) {
    return record;
  }
  const moved = <One extends InShape>(said: readonly One[]): readonly One[] => [
    ...said.filter((one) => !isDeepStrictEqual(one.in, holder)),
    ...saidWithCopies(said, holder, copies).map((one) => ({ ...one, in: holder })),
  ];
  const shapes = record.places.flatMap((one) => (one.thing === 'shape' ? [one] : []));
  return {
    ...record,
    places: [...record.places.filter(({ thing }) => thing === 'part'), ...moved(shapes)],
    closed: moved(record.closed),
  };
}
