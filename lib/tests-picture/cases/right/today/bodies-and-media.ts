import type { FamilyExpectations } from '../expectations.js';

/** What today's Castr does with request bodies and media types. */
export const BODIES_AND_MEDIA: FamilyExpectations = {
  'TypeScript types hold': {
    refused: ['media-type.itemSchema'],
  },
  'endpoint definitions hold': {
    right: ['request-body.description', 'media-type.schema'],
    refused: ['media-type.itemSchema'],
  },
};
