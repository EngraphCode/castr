/** A note for whoever maintains a schema, and a link for a person to follow. */

import type { Group } from '../kinds.js';

export const NOTES_AND_LINKS: Group = {
  unit: 'P8b',
  kinds: {
    'Draft 2020-12 keyword': {
      $comment: { held: ['Noted.note'] },
    },
    'Draft-07 keyword': {
      $comment: { held: ['Noted.note'] },
    },
    'JSON Schema text': {
      'JT-041': { held: ['Noted.note'] },
    },
    'OpenAPI schema vocabulary': {
      'schema.externalDocs': { held: ['Noted.more'] },
      'external-docs.description': { held: ['Link.description'] },
      'external-docs.url': { held: ['Link.url'] },
      'external-docs[x-]': { held: ['Link.extensions'] },
    },
  },
};
