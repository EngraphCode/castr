/** How a value is written as XML. */

import type { Group } from '../kinds.js';

export const XML: Group = {
  unit: 'P8f',
  kinds: {
    'OpenAPI text': {
      'OT-129': { held: ['AsXml.node', 'XmlNode[element]', 'XmlNode[none]'] },
      'OT-130': { held: ['XmlName.name'] },
      'OT-132': { held: ['XmlNode[element]'] },
    },
    'OpenAPI schema vocabulary': {
      'schema.xml': { held: ['InXml.asXml'] },
      'xml.attribute': { held: ['XmlNode[attribute]'] },
      'xml.name': { held: ['XmlName.name'] },
      'xml.namespace': { held: ['XmlName.namespace'] },
      'xml.nodeType': { held: ['AsXml.node'] },
      'xml.prefix': { held: ['XmlName.prefix'] },
      'xml.wrapped': { held: ['XmlNode[element]'] },
      'xml[x-]': { held: ['AsXml.extensions'] },
    },
  },
};
