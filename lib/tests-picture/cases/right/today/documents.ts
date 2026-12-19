import type { DocumentExpectations } from '../expectations.js';

/** What today's Castr does with the whole documents. */
export const TODAY_DOCUMENTS: DocumentExpectations = {
  notConverted: {
    // A document of webhooks only: no endpoint definition is made from a webhook.
    'webhook-example': 'converted, converted, nothing',
    // Documents with no named schema: every schema is written in place.
    'non-oauth-scopes': 'nothing, nothing, converted',
    'api-with-examples': 'nothing, nothing, converted',
    'callback-example': 'nothing, nothing, converted',
  },
  // The document's uses of `additionalProperties` and `propertyNames` are a closed
  // object and the two rows of a map, each a row of its own and none refused.
  rowsThatStopOak: [],
};
