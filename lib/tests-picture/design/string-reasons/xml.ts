/** Why `types/xml.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

const XML_NAME =
  'a name of XML (Namespaces in XML, NCName): one token, with no parts. OpenAPI does not hold a document to it, and real ones break it';

export const XML_REASONS: Reasons = {
  leaves: {
    'AsXml.extensions': { why: 'data', what: 'fields no format defines, by name' },
    'XmlName.name': { why: 'grammar', what: 'an element or an attribute', grammar: XML_NAME },
    'XmlName.namespace': {
      why: 'grammar',
      what: 'a namespace, compared with another character by character',
      grammar: 'an IRI that is not relative (RFC 3987), never followed or taken apart',
    },
    'XmlName.prefix': { why: 'grammar', what: 'a prefix of a namespace', grammar: XML_NAME },
  },
  asks: ['XmlName.name', 'XmlName.namespace', 'XmlName.prefix'],
};
