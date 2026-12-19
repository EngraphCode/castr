/** Why `types/scheme.ts` holds each of its strings. */

import { ADDRESS, HTTP_TOKEN, type Reasons } from './reason.js';

export const SCHEME_REASONS: Reasons = {
  leaves: {
    'Flow.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Flow.refresh': {
      why: 'grammar',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Flow.scopes': { why: 'data', what: 'the names of scopes, each with words for a person' },
    'Scheme.by.authorisationCode.authorise': {
      why: 'grammar',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.by.authorisationCode.token': {
      why: 'grammar',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.by.bearerFormat': { why: 'text', what: 'words for a person' },
    'Scheme.by.clientCredentials.token': {
      why: 'grammar',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.by.deviceAuthorisation.device': {
      why: 'grammar',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.by.deviceAuthorisation.token': {
      why: 'grammar',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.by.discovery': {
      why: 'grammar',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.by.flowsExtensions': { why: 'data', what: 'the names of fields no format defines' },
    'Scheme.by.implicit.authorise': {
      why: 'grammar',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.by.metadata': {
      why: 'grammar',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.by.name': {
      why: 'grammar',
      what: 'the name of a key, or of an HTTP authentication scheme',
      grammar: HTTP_TOKEN,
    },
    'Scheme.by.password.token': {
      why: 'grammar',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.description': { why: 'text', what: 'words for a person' },
    'Scheme.extensions': { why: 'data', what: 'the names of fields no format defines' },
  },
  asks: [
    'Flow.refresh',
    'Scheme.by.authorisationCode.authorise',
    'Scheme.by.authorisationCode.token',
    'Scheme.by.clientCredentials.token',
    'Scheme.by.deviceAuthorisation.device',
    'Scheme.by.deviceAuthorisation.token',
    'Scheme.by.discovery',
    'Scheme.by.implicit.authorise',
    'Scheme.by.metadata',
    'Scheme.by.name',
    'Scheme.by.password.token',
  ],
};
