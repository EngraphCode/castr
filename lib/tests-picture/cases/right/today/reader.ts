import type { ReaderExpectations } from '../expectations.js';

/** What it says of an input it reads that holds one schema and no operation. */
const READS =
  'Zod: 1 validator; TypeScript: 1 type; endpoint definitions: the module holds no endpoint definitions';

function notLoaded(why: string): string {
  return `Failed to load OpenAPI document (the input): ${why}`;
}

/** What today's Castr does with each input of the reader's cases. */
export const TODAY_READER: ReaderExpectations = {
  'a 3.1 document with the required fields': { verdict: 'right', says: READS },
  'a 3.2 document with the required fields': { verdict: 'right', says: READS },
  'the same 3.1 document written as YAML': { verdict: 'right', says: READS },
  'JSON that stops before it closes': {
    verdict: 'refuses, with no kind',
    says: notLoaded(
      'Failed to resolve input: Please provide a valid string value or pass a loader to process the input',
    ),
  },
  'YAML with a mapping that does not close': {
    verdict: 'refuses, with no kind',
    says: notLoaded(
      'Failed to resolve input: Please provide a valid string value or pass a loader to process the input',
    ),
  },
  'an OpenAPI 2.0 document': { verdict: 'reads it', says: READS },
  'a `swagger` field beside `openapi: 3.1.0`': {
    verdict: 'refuses, with no kind',
    says: notLoaded(
      'Invalid OpenAPI 3.1.0 document: ❌ Error 1: Location: (root) Issue: Property openapi is not expected to be here ❌ Error 2: Location: (root) Issue: Property components is not expected to be here',
    ),
  },
  'no `openapi` field': {
    verdict: 'refuses, with no kind',
    says: notLoaded(
      "Invalid OpenAPI document: ❌ Error 1: Location: (root) Issue: Can't find supported Swagger/OpenAPI version in the provided document, version must be a string.",
    ),
  },
  'an OpenAPI 3.0.3 document': { verdict: 'reads it', says: READS },
  '`openapi: 4.0.0`': {
    verdict: 'refuses, with no kind',
    says: notLoaded(
      "Invalid OpenAPI 4.0.0 document: ❌ Error 1: Location: (root) Issue: Can't find supported Swagger/OpenAPI version in the provided document, version must be a string.",
    ),
  },
  '`openapi: 3.1` written as a YAML number': {
    verdict: 'refuses, with no kind',
    says: notLoaded(
      "Invalid OpenAPI document: ❌ Error 1: Location: (root) Issue: Can't find supported Swagger/OpenAPI version in the provided document, version must be a string.",
    ),
  },
  '`jsonSchemaDialect` naming Draft-07': { verdict: 'reads it', says: READS },
  '`jsonSchemaDialect` naming Draft 2020-12': { verdict: 'right', says: READS },
  'a component schema whose `$schema` names Draft-07': { verdict: 'reads it', says: READS },
  'a component schema whose `$schema` is a number': { verdict: 'not judged', says: READS },
  'a 3.2 document whose `jsonSchemaDialect` names the 3.1 dialect': {
    verdict: 'reads it',
    says: READS,
  },
  'a 3.1 document whose `jsonSchemaDialect` names the 3.1 dialect at a revision': {
    verdict: 'right',
    says: READS,
  },
  'a 3.1 document whose `jsonSchemaDialect` names the 3.1 dialect as `base`': {
    verdict: 'right',
    says: READS,
  },
  'a `jsonSchemaDialect` naming the 3.1 dialect at a date no pinned file names': {
    verdict: 'not judged',
    says: READS,
  },
  'a `jsonSchemaDialect` with a path below the 3.1 dialect': { verdict: 'reads it', says: READS },
  'a `jsonSchemaDialect` that is a number': {
    verdict: 'refuses, with no kind',
    says: notLoaded(
      'Invalid OpenAPI 3.1.0 document: ❌ Error 1: Location: jsonSchemaDialect Issue: type must be string',
    ),
  },
  '`swagger: null` beside `openapi: 3.1.0`': {
    verdict: 'refuses, with no kind',
    says: notLoaded(
      'Invalid OpenAPI 3.1.0 document: ❌ Error 1: Location: (root) Issue: Property swagger is not expected to be here',
    ),
  },
  'a list where the document stands': {
    verdict: 'refuses, with no kind',
    says: notLoaded(
      "Invalid OpenAPI document: ❌ Error 1: Location: (root) Issue: Can't find JSON, YAML or filename in data.",
    ),
  },
  'a 3.1 document that passes the revision 0.8.0 names and fails the latest': {
    verdict: 'right',
    says: 'Zod: 1 validator; TypeScript: 1 type; endpoint definitions: 1 endpoint definition',
  },
  'a number larger than a JavaScript number holds': { verdict: 'not judged', says: READS },
  'an OpenAPI 3.0.3 document in YAML that also holds `.inf`': { verdict: 'reads it', says: READS },
  'a 3.1 document in YAML that holds `.inf`': { verdict: 'not judged', says: READS },
  'a document with no `info`': {
    verdict: 'refuses, with no kind',
    says: notLoaded(
      "Invalid OpenAPI 3.1.0 document: ❌ Error 1: Location: (root) Issue: must have required property 'info'",
    ),
  },
  'a field the root does not have': {
    verdict: 'refuses, with no kind',
    says: notLoaded(
      'Invalid OpenAPI 3.2.0 document: ❌ Error 1: Location: (root) Issue: Property bogus is not expected to be here',
    ),
  },
};
