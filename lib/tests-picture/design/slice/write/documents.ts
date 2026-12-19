/**
 * What the writers do with a description that says which documents it is made of. Each makes
 * one thing from one document, so each refuses it, by the document that is the entry.
 */

import type { Root } from '../../root.js';
import { notYetBuilt } from './refusal.js';
import type { Written } from './refusal.js';

export function refusedDocuments({ documents }: Root): Written<never>[] {
  if (documents === undefined) {
    return [];
  }
  const { made, entry } = documents;
  const what = {
    'of one': 'a document got at an address',
    'of several': 'a description of several documents',
  }[made];
  const at = { definition: { resource: entry.is, place: [] }, steps: [] };
  return [notYetBuilt(at, 'documents', what)];
}
