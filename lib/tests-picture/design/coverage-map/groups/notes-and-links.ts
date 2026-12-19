/** A note for whoever maintains a schema, and a link for a person to follow. */

import type { Group } from '../kinds.js';

export const NOTES_AND_LINKS: Group = {
  unit: 'P8b',
  kinds: {
    'Draft 2020-12 keyword': {
      $comment: { owed: 'a note for whoever maintains the schema; no element' },
    },
    'Draft-07 keyword': {
      $comment: { owed: 'a note for whoever maintains the schema; no element' },
    },
    'JSON Schema text': {
      'JT-041': { owed: 'a comment a tool may remove: no element' },
    },
    'OpenAPI schema vocabulary': {
      'schema.externalDocs': { owed: 'a link for a person to follow, said of a shape: no element' },
      'external-docs.description': {
        owed: 'held on an API, an operation and a tag as `Link`, and not on a shape',
      },
      'external-docs.url': {
        owed: 'held on an API, an operation and a tag as `Link`, and not on a shape',
      },
      'external-docs[x-]': { owed: 'fields no format defines, on this object: no place for them' },
    },
  },
};
