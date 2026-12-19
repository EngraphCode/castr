/** Descriptions of several documents, what the text leaves undefined, and data that is not one JSON value. */

import type { Group } from '../kinds.js';

export const DOCUMENTS_AND_DATA: Group = {
  unit: 'P8j',
  kinds: {
    'OpenAPI text': {
      'OT-003': { held: ['Unsettled[undefined]', 'Unsettled[left to its reader]'] },
      'OT-014': {
        held: ['DefinitionId.resource', 'Documents[of several]', 'OtherDocument.says'],
      },
      // Which of the two kinds each address is, its place says: `addresses.ts`.
      'OT-017': { held: ['ResourceId.resource', 'SourceDocument.is', 'SourceDocument.from'] },
      // True of every parameter in a path, so the location says it: `neverUnescaped`.
      'OT-034': { held: ['ParameterLocation', 'Parameter.location'] },
      // The media type says that each is an event once parsed: `events.ts`.
      'OT-076': { held: ['MediaRange', 'Media.each'] },
      // The media type says that content is bytes, whose length is in octets: `octets.ts`.
      'OT-082': { held: ['MediaRange', 'StringPart.length'] },
    },
  },
};
