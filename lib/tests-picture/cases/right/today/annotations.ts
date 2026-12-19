import type { FamilyExpectations } from '../expectations.js';

/** What today's Castr does with what a schema says and does not decide. */
export const ANNOTATIONS: FamilyExpectations = {
  'Zod validators hold': {
    right: [
      'keyword:title',
      'keyword:description',
      'keyword:default',
      'keyword:examples',
      'schema.example',
      'schema.externalDocs',
      'external-docs.url',
      'external-docs.description',
      'extensible[an `x-` extension]',
      'schema.xml',
      'xml.name',
      'xml.namespace',
      'xml.prefix',
      'xml.attribute',
      'xml.wrapped',
      'xml.nodeType=element',
      'xml.nodeType=attribute',
      'xml.nodeType=text',
      'xml.nodeType=cdata',
      'xml.nodeType=none',
    ],
    refused: ['text:format: password', 'text:format: a value no specification defines'],
  },
};
