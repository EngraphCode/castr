/** Why `Said`, in `types/shape.ts`, holds each of its strings. */

import type { Reasons } from './reason.js';

export const SAID_REASONS: Reasons = {
  leaves: {
    'Said.description': { why: 'text', what: 'words for a person' },
    'Said.entryNames': { why: 'data', what: 'what a program calls the values of a list' },
    'Said.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Said.format': {
      why: 'grammar',
      is: 'a single token',
      what: 'the name of a format that decides nothing of a shape',
      grammar:
        'a format attribute (JSON Schema Validation 7), which SPEC-AR-3 names among the strings with a grammar',
      doubt: 'JSON Schema lets any text stand here',
    },
    'Said.title': { why: 'text', what: 'words for a person' },
  },
  asks: ['Said.format'],
};
