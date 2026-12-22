/**
 * What the writers do with a description that says which documents it is made of. Each makes
 * one thing from one document, so each refuses it, by the document that is the entry.
 */

import type { ResourceId } from '../../model.js';
import { isPart } from '../../root.js';
import type { Filed, Kind, Root } from '../../root.js';
import { notYetBuilt } from './refusal.js';
import type { ModelPlace, Written } from './refusal.js';

/** Why a use that stands where a part is defined is refused. */
export const FILED = 'it is filed under a name, with words of its own';

/**
 * What no writer says yet of a description as a whole, whatever it makes: the documents it is
 * of, the vocabularies a resource declares, and a use of a part that is filed as a part is.
 */
export function refusedOfAny(root: Root): Written<never>[] {
  const filed: readonly Filed<Kind>[] = Object.values(root.definitions).flat();
  return [
    ...refusedDocuments(root),
    ...root.resources
      .filter(({ vocabularies }) => vocabularies !== undefined)
      .map(({ id }) => notYetBuilt(wholeOf(id), 'resources', 'it declares vocabularies')),
    ...filed
      .filter((one) => !isPart(one))
      .map(({ id }) => notYetBuilt({ definition: id, steps: [] }, 'a use of a part', FILED)),
  ];
}

function wholeOf(resource: ResourceId): ModelPlace {
  return { definition: { resource, place: [] }, steps: [] };
}

function refusedDocuments({ documents }: Root): Written<never>[] {
  if (documents === undefined) {
    return [];
  }
  const { made, entry } = documents;
  const what = {
    'of one': 'a document got at an address',
    'of several': 'a description of several documents',
  }[made];
  return [notYetBuilt(wholeOf(entry.is), 'documents', what)];
}
