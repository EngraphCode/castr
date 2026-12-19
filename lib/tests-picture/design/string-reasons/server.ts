/** Why `types/server.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const SERVER_REASONS: Reasons = {
  leaves: {
    'Server.description': { why: 'text', what: 'words for a person' },
    'Server.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Server.name': { why: 'data', what: 'a name that refers to a server' },
    'Server.template': {
      why: 'grammar',
      is: 'none of the four',
      what: 'the own text of a server’s address, whose parts are beside it',
      grammar: 'a server URL with variables in braces (OpenAPI 4.8.5)',
      doubt:
        'Its parts are beside it and say all of it, so it can be printed from them and need not be held',
    },
    'Server.variables': { why: 'data', what: 'the names of a server’s variables' },
    'Server.variables.allowed': { why: 'data', what: 'the values a variable may take' },
    'Server.variables.default': {
      why: 'data',
      what: 'the value a variable takes unless another is given',
    },
    'Server.variables.description': { why: 'text', what: 'words for a person' },
    'Server.variables.extensions': { why: 'data', what: 'the names of fields no format defines' },
  },
  asks: ['Server.template'],
};
