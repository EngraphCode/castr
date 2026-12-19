/** Why `types/scheme.ts` holds each of its strings. */

import { ADDRESS, HTTP_TOKEN, SCOPE, type Reasons } from './reason.js';

export const SCHEME_REASONS: Reasons = {
  leaves: {
    'Flow.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Flow.refresh': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Flow.scopes': {
      why: 'grammar',
      is: 'a single token',
      what: 'the names of scopes, each with words for a person',
      grammar: SCOPE,
    },
    'Scheme.by.authorisationCode.authorise': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.by.authorisationCode.token': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.by.bearerFormat': { why: 'text', what: 'words for a person' },
    'Scheme.by.clientCredentials.token': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.by.deviceAuthorisation.device': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.by.deviceAuthorisation.token': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.by.discovery': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.by.flowsExtensions': { why: 'data', what: 'the names of fields no format defines' },
    'Scheme.by.implicit.authorise': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.by.metadata': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.by[http].name': {
      why: 'grammar',
      is: 'a single token',
      what: 'the name of an HTTP authentication scheme',
      grammar: HTTP_TOKEN,
    },
    'Scheme.by[key].name': {
      why: 'grammar',
      is: 'a single token',
      what: 'the name of the header, query parameter or cookie that holds a key',
      grammar: HTTP_TOKEN,
      doubt: 'It is a token of a header and of a cookie. Of a query any text may stand here',
    },
    'Scheme.by.password.token': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Scheme.description': { why: 'text', what: 'words for a person' },
    'Scheme.extensions': { why: 'data', what: 'the names of fields no format defines' },
  },
  asks: [
    'Flow.refresh',
    'Flow.scopes',
    'Scheme.by.authorisationCode.authorise',
    'Scheme.by.authorisationCode.token',
    'Scheme.by.clientCredentials.token',
    'Scheme.by.deviceAuthorisation.device',
    'Scheme.by.deviceAuthorisation.token',
    'Scheme.by.discovery',
    'Scheme.by.implicit.authorise',
    'Scheme.by.metadata',
    'Scheme.by[http].name',
    'Scheme.by[key].name',
    'Scheme.by.password.token',
  ],
};
