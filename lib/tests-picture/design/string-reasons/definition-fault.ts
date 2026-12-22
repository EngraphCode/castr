/** Why `definition-fault.ts` holds each of its strings. */

import { ANCHOR, COMPONENT_NAME, type Reasons } from './reason.js';

export const DEFINITION_FAULT_REASONS: Reasons = {
  leaves: {
    'DefinitionFault[anchor of nothing].anchor': {
      why: 'grammar',
      is: 'a single token',
      what: 'the dynamic anchor that leads to nothing',
      grammar: ANCHOR,
    },
    'DefinitionFault[one name for two].name': {
      why: 'grammar',
      is: 'a single token',
      what: 'the name a document files two things of one kind under',
      grammar: COMPONENT_NAME,
      doubt: 'The name of a tag may be any text',
    },
  },
  asks: ['DefinitionFault[anchor of nothing].anchor', 'DefinitionFault[one name for two].name'],
};
