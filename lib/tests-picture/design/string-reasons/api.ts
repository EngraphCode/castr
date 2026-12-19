/** Why `types/api.ts` holds each of its strings. */

import { ADDRESS, type Reasons } from './reason.js';

export const API_REASONS: Reasons = {
  leaves: {
    'Api.componentsExtensions': { why: 'data', what: 'the names of fields no format defines' },
    'Api.contact.email': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'an address to write to',
      grammar: 'an email address (RFC 5322)',
      doubt: 'It is written to and not followed, and it has two parts. Nothing reads them',
    },
    'Api.contact.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Api.contact.name': { why: 'text', what: 'the name of whom to write to' },
    'Api.contact.url': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Api.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Api.informationExtensions': { why: 'data', what: 'the names of fields no format defines' },
    'Api.licence.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Api.licence.held.spdx': {
      why: 'grammar',
      is: 'none of the four',
      what: 'a licence, by its identifier',
      grammar: 'an SPDX licence expression',
      doubt:
        'An expression may join licences by AND, OR and WITH, so it has parts. One identifier alone has none',
    },
    'Api.licence.held.url': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Api.licence.name': { why: 'text', what: 'the name of a licence' },
    'Api.pathsExtensions': { why: 'data', what: 'the names of fields no format defines' },
    'Api.terms': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Api.title': { why: 'text', what: 'words for a person' },
    'Api.version': { why: 'data', what: 'the version a description gives its API' },
    'Api.webhooks': { why: 'data', what: 'the names of webhooks' },
  },
  asks: [
    'Api.contact.email',
    'Api.contact.url',
    'Api.licence.held.spdx',
    'Api.licence.held.url',
    'Api.terms',
  ],
};
