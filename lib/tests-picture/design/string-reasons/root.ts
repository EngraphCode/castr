/** Why `root.ts` holds each of its strings. */

import { ANCHOR, HTTP_TOKEN, type Reasons } from './reason.js';

export const ROOT_REASONS: Reasons = {
  leaves: {
    'Defined.aliases': {
      why: 'grammar',
      what: 'the names a source gave a definition: a key, an anchor, an identifier',
      grammar: 'an anchor (JSON Schema core 8.2.2) and a URI (RFC 3986) are among them',
    },
    'Fault[anchor of nothing].anchor': {
      why: 'grammar',
      what: 'the dynamic anchor that leads to nothing',
      grammar: ANCHOR,
    },
    'Fault[required beside its field].key': {
      why: 'data',
      what: 'the name of a key that an object says twice must be present',
    },
    'Fault[template of another path].template': {
      why: 'grammar',
      what: 'the own text of a path that does not read as its parts',
      grammar: 'a path with variables in braces (the Paths Object of OpenAPI)',
    },
    'Fault[template of another server].template': {
      why: 'grammar',
      what: 'the own text of a server’s address that does not read as its parts',
      grammar: 'a server URL with variables in braces (OpenAPI 4.8.5)',
    },
    'RootPath.template': {
      why: 'grammar',
      what: 'the own text of a path, whose parts are beside it',
      grammar: 'a path with variables in braces (the Paths Object of OpenAPI)',
    },
    'RootApi.webhooks': { why: 'data', what: 'the names of webhooks' },
    'RootCallback.calls.to': {
      why: 'data',
      what: 'the text between the readings in a callback’s address',
    },
    'RootEncoding.headers': {
      why: 'grammar',
      what: 'the headers of one part of a body, by name',
      grammar: HTTP_TOKEN,
    },
    'RootEncodings[name].names': {
      why: 'data',
      what: 'the names of the properties encodings are given for',
    },
    'RootHeader.examples': { why: 'data', what: 'the names of examples' },
    'RootMedia.examples': { why: 'data', what: 'the names of examples' },
    'RootOperation.callbacks': { why: 'data', what: 'the names of callbacks' },
    'RootParameter.examples': { why: 'data', what: 'the names of examples' },
    'RootRequired.asks': { why: 'data', what: 'the names of scopes or roles a requirement asks' },
    'RootResponse.follows': { why: 'data', what: 'the names of links' },
    'RootResponse.headers': {
      why: 'grammar',
      what: 'the headers of a response, by name',
      grammar: HTTP_TOKEN,
    },
  },
  asks: [
    'Defined.aliases',
    'Fault[anchor of nothing].anchor',
    'Fault[template of another path].template',
    'Fault[template of another server].template',
    'RootEncoding.headers',
    'RootPath.template',
    'RootResponse.headers',
  ],
};
