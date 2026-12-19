/**
 * What becomes of each thing a description says of a part: the module of types carries it,
 * or a type says the same with it and without it, or it is refused where it stands.
 */

import type { Defined, RootApi } from '../../../root.js';
import { notYetBuilt } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

type Fate = 'carried' | 'no effect on a type' | 'not yet built';

/** A fate for everything that can be said, so that an addition to the model is decided here. */
type Fates<Part> = { readonly [K in keyof Part]-?: Fate };

const CARRIER = {
  description: 'no effect on a type',
  required: 'carried',
  deprecated: 'no effect on a type',
  // Its style is how a value is written on the wire, which a type does not hold.
  carried: 'carried',
  examples: 'no effect on a type',
  extensions: 'no effect on a type',
} as const;

const API: Fates<RootApi> = {
  title: 'no effect on a type',
  version: 'no effect on a type',
  summary: 'no effect on a type',
  description: 'no effect on a type',
  terms: 'no effect on a type',
  contact: 'no effect on a type',
  licence: 'no effect on a type',
  more: 'no effect on a type',
  servers: 'no effect on a type',
  security: 'no effect on a type',
  tags: 'no effect on a type',
  paths: 'carried',
  webhooks: 'not yet built',
  extensions: 'no effect on a type',
};

interface Parts {
  readonly 'path-item': Fates<Defined<'path-item'>['is']>;
  readonly operation: Fates<Defined<'operation'>['is']>;
  readonly parameter: Fates<Defined<'parameter'>['is']>;
  readonly header: Fates<Defined<'header'>['is']>;
  readonly body: Fates<Defined<'body'>['is']>;
  readonly media: Fates<Defined<'media'>['is']>;
  readonly response: Fates<Defined<'response'>['is']>;
}

export type WrittenKind = keyof Parts;

const PARTS: Parts = {
  'path-item': {
    summary: 'no effect on a type',
    description: 'no effect on a type',
    servers: 'no effect on a type',
    parameters: 'carried',
    operations: 'carried',
    extensions: 'no effect on a type',
  },
  operation: {
    summary: 'no effect on a type',
    description: 'no effect on a type',
    name: 'carried',
    tags: 'no effect on a type',
    more: 'no effect on a type',
    parameters: 'carried',
    body: 'carried',
    responses: 'carried',
    callbacks: 'not yet built',
    deprecated: 'no effect on a type',
    security: 'no effect on a type',
    servers: 'no effect on a type',
    extensions: 'no effect on a type',
  },
  parameter: {
    ...CARRIER,
    name: 'carried',
    location: 'carried',
    // The empty text it allows may be no value of its shape.
    mayBeEmpty: 'not yet built',
  },
  header: CARRIER,
  body: {
    description: 'no effect on a type',
    required: 'carried',
    content: 'carried',
    extensions: 'no effect on a type',
  },
  media: {
    whole: 'carried',
    each: 'not yet built',
    // How the parts of a body are written on the wire, which a type does not hold.
    encodings: 'no effect on a type',
    examples: 'no effect on a type',
    extensions: 'no effect on a type',
  },
  response: {
    summary: 'no effect on a type',
    description: 'no effect on a type',
    headers: 'carried',
    content: 'carried',
    follows: 'no effect on a type',
    extensions: 'no effect on a type',
  },
};

/** Whether a description says anything here: an empty list says as much as none. */
function isSaid(value: unknown): boolean {
  if (value instanceof Map) {
    return value.size > 0;
  }
  return value !== undefined && value !== false && !(Array.isArray(value) && value.length === 0);
}

function refused(what: string, is: object, fates: object, at: ModelPlace): Written<never>[] {
  const said = new Map<string, unknown>(Object.entries(is));
  return Object.entries(fates)
    .filter(([field, fate]) => fate === 'not yet built' && isSaid(said.get(field)))
    .map(([field]) => notYetBuilt(at, what, field));
}

/** A refusal for each thing said of a part that the module does not write yet. */
export function refusedFacts<K extends WrittenKind>(
  kind: K,
  is: Defined<K>['is'],
  at: ModelPlace,
): Written<never>[] {
  return refused(kind, is, PARTS[kind], at);
}

export function refusedOfApi(api: RootApi, at: ModelPlace): Written<never>[] {
  return refused('an API', api, API, at);
}
