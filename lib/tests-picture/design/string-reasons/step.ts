/** Why `types/step.ts` holds each of its strings. */

import { COMPONENT_NAME, HTTP_TOKEN, type Reasons } from './reason.js';

export const STEP_REASONS: Reasons = {
  leaves: {
    'Step[callback].name': { why: 'data', what: 'the name of a callback' },
    'Step[data].path': { why: 'data', what: 'the keys that lead to a schema inside other data' },
    'Step[example].name': { why: 'data', what: 'the name of an example' },
    'Step[field].name': { why: 'data', what: 'the name of a field' },
    'Step[follow].name': { why: 'data', what: 'the name of a link' },
    'Step[header].name': {
      why: 'grammar',
      what: 'the name of a header',
      grammar: HTTP_TOKEN,
    },
    'Step[named].name': { why: 'data', what: 'the key a definition is filed under' },
    'Step[parameter].name': { why: 'data', what: 'the name of a parameter' },
    'Step[part].name': {
      why: 'grammar',
      what: 'the name a part of a description is filed under',
      grammar: COMPONENT_NAME,
    },
    'Step[webhook].name': { why: 'data', what: 'the name of a webhook' },
  },
  asks: ['Step[header].name', 'Step[part].name'],
};
