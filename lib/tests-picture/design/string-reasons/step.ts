/** Why `types/step.ts` holds each of its strings. */

import { COMPONENT_NAME, HTTP_TOKEN, type Reasons } from './reason.js';

export const STEP_REASONS: Reasons = {
  leaves: {
    'Step[callback].name': { why: 'data', what: 'the name of a callback' },
    'Step[data].path': { why: 'data', what: 'the keys that lead to a schema inside other data' },
    'Step[example].name': { why: 'data', what: 'the name of an example' },
    'Step[field].name': { why: 'data', what: 'the name of a field' },
    'Step[follow].name': {
      why: 'grammar',
      is: 'a single token',
      what: 'the name of a link',
      grammar: COMPONENT_NAME,
    },
    'Step[header].name': {
      why: 'grammar',
      is: 'a single token',
      what: 'the name of a header',
      grammar: HTTP_TOKEN,
    },
    'Step[named].name': { why: 'data', what: 'the key a definition is filed under' },
    'Step[parameter].name': {
      why: 'grammar',
      is: 'a single token',
      what: 'the name of a parameter',
      grammar: HTTP_TOKEN,
      doubt:
        'It is a token only of a header, where case is ignored. Of a query, a path or a cookie any text may stand here',
    },
    'Step[part].name': {
      why: 'grammar',
      is: 'a single token',
      what: 'the name a part of a description is filed under',
      grammar: COMPONENT_NAME,
      doubt: 'The name of a tag may be any text, and it is filed here too',
    },
    'Step[webhook].name': { why: 'data', what: 'the name of a webhook' },
  },
  asks: ['Step[follow].name', 'Step[header].name', 'Step[parameter].name', 'Step[part].name'],
};
