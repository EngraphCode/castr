/** How a value is written as XML. */

import type { Group } from '../kinds.js';

export const XML: Group = {
  unit: 'P8f',
  kinds: {
    'OpenAPI text': {
      'OT-129': { owed: 'how a value is written as XML: no element' },
      'OT-130': { owed: 'how a value is written as XML: no element' },
      'OT-132': { owed: 'how a value is written as XML: no element' },
    },
    'OpenAPI schema vocabulary': {
      'schema.xml': { owed: 'how a value is written as XML: no element' },
      'xml.attribute': { owed: 'how a value is written as XML: no element' },
      'xml.name': { owed: 'how a value is written as XML: no element' },
      'xml.namespace': { owed: 'how a value is written as XML: no element' },
      'xml.nodeType': { owed: 'how a value is written as XML: no element' },
      'xml.prefix': { owed: 'how a value is written as XML: no element' },
      'xml.wrapped': { owed: 'how a value is written as XML: no element' },
      'xml[x-]': { owed: 'fields no format defines, on this object: no place for them' },
    },
  },
};
