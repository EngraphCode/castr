/** Why `types/server.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const SERVER_REASONS: Reasons = {
  leaves: {
    'Server.description': { why: 'text', what: 'words for a person' },
    'Server.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Server.name': { why: 'data', what: 'a name that refers to a server' },
    'Server.variables': { why: 'data', what: 'the names of a server’s variables' },
    'Server.variables.allowed': { why: 'data', what: 'the values a variable may take' },
    'Server.variables.default': {
      why: 'data',
      what: 'the value a variable takes unless another is given',
    },
    'Server.variables.description': { why: 'text', what: 'words for a person' },
    'Server.variables.extensions': { why: 'data', what: 'the names of fields no format defines' },
  },
  asks: [],
};
