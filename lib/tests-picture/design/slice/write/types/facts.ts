/**
 * What becomes of each thing a description says of a part in the module of types. What is
 * left out is what has no effect on a type: the type is the same with it and without it.
 */

import type { Api } from '../../../boundary.js';
import type { Defined } from '../../../root.js';
import { refusedFacts as refusedBy } from '../facts.js';
import type { Fates, FatesByKind } from '../facts.js';
import type { ModelPlace, Written } from '../refusal.js';

export type WrittenKind =
  'path-item' | 'operation' | 'parameter' | 'header' | 'body' | 'media' | 'response';

const CARRIER = {
  description: 'left out',
  required: 'written',
  deprecated: 'left out',
  // Its style is how a value is written on the wire, which a type does not hold.
  carried: 'written',
  example: 'left out',
  examples: 'left out',
  extensions: 'left out',
} as const;

const API: Fates<Api> = {
  title: 'left out',
  version: 'left out',
  summary: 'left out',
  description: 'left out',
  terms: 'left out',
  contact: 'left out',
  licence: 'left out',
  more: 'left out',
  servers: 'left out',
  security: 'left out',
  tags: 'left out',
  paths: 'written',
  webhooks: 'not yet built',
  extensions: 'left out',
  informationExtensions: 'left out',
  componentsExtensions: 'left out',
  pathsExtensions: 'left out',
};

const PARTS: FatesByKind<WrittenKind> = {
  'path-item': {
    from: 'not yet built',
    summary: 'left out',
    description: 'left out',
    servers: 'left out',
    parameters: 'written',
    operations: 'written',
    extensions: 'left out',
  },
  operation: {
    summary: 'left out',
    description: 'left out',
    name: 'written',
    tags: 'left out',
    more: 'left out',
    parameters: 'written',
    body: 'written',
    responses: 'written',
    responsesExtensions: 'left out',
    callbacks: 'not yet built',
    deprecated: 'left out',
    security: 'left out',
    servers: 'left out',
    extensions: 'left out',
  },
  parameter: {
    ...CARRIER,
    name: 'written',
    location: 'written',
    // The empty text it allows may be no value of its shape.
    mayBeEmpty: 'not yet built',
  },
  header: CARRIER,
  body: {
    description: 'left out',
    required: 'written',
    content: 'written',
    extensions: 'left out',
  },
  media: {
    whole: 'written',
    each: 'not yet built',
    // How the parts of a body are written on the wire, which a type does not hold.
    encodings: 'left out',
    example: 'left out',
    examples: 'left out',
    extensions: 'left out',
  },
  response: {
    summary: 'left out',
    description: 'left out',
    headers: 'written',
    content: 'written',
    follows: 'left out',
    extensions: 'left out',
  },
};

/** A refusal for each thing said of a part that the module does not write yet. */
export function refusedFacts<K extends WrittenKind>(
  kind: K,
  is: Defined<K>['is'],
  at: ModelPlace,
): Written<never>[] {
  return refusedBy(kind, is, PARTS[kind], at);
}

export function refusedOfApi(api: Api, at: ModelPlace): Written<never>[] {
  return refusedBy('an API', api, API, at);
}
