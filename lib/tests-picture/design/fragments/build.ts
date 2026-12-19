/**
 * Short ways to write a whole document of the cases by hand, as the root that joins its halves.
 */

import { DOCUMENT, at } from '../build.js';
import { NOTHING, address, on } from '../build-boundary.js';
import type { Api, Use } from '../boundary.js';
import type { DefinitionId, EdgeTo, ResourceId, Step, TemplatePart } from '../model.js';
import type { Defined, Definitions, Kind, Root } from '../root.js';

type PartStep = Extract<Step, { readonly step: 'part' }>;

const NO_DEFINITIONS: Definitions = {
  shape: [],
  'path-item': [],
  operation: [],
  parameter: [],
  header: [],
  body: [],
  media: [],
  response: [],
  example: [],
  follow: [],
  callback: [],
  scheme: [],
  tag: [],
};

const API: Api = {
  title: 'An API',
  version: '1',
  servers: [{ address: address('/'), variables: NOTHING, extensions: NOTHING }],
  security: [],
  tags: [],
  paths: [],
  webhooks: NOTHING,
  informationExtensions: NOTHING,
  componentsExtensions: NOTHING,
  pathsExtensions: NOTHING,
  extensions: NOTHING,
};

export const ITEM: Defined<'path-item'>['is'] = {
  parameters: [],
  operations: [],
  extensions: NOTHING,
};

export const OPERATION: Defined<'operation'>['is'] = {
  tags: [],
  parameters: [],
  responses: [],
  callbacks: NOTHING,
  responsesExtensions: NOTHING,
  deprecated: false,
  extensions: NOTHING,
};

export const OK: Defined<'response'>['is'] = {
  description: 'ok',
  headers: NOTHING,
  content: [],
  follows: NOTHING,
  extensions: NOTHING,
};

export const PARAMETER: Pick<
  Defined<'parameter'>['is'],
  'deprecated' | 'mayBeEmpty' | 'examples' | 'extensions'
> = { deprecated: false, mayBeEmpty: false, examples: NOTHING, extensions: NOTHING };

/** The step to a part that is filed under a name among those of its kind. */
export function filed(kind: PartStep['kind'], name: string): Step {
  return { step: 'part', kind, name };
}

export const OK_ANSWER: Step = { step: 'response', on: on(200) };

export function edge<K extends Kind>(kind: K, to: DefinitionId): EdgeTo<K> {
  return { kind, target: { state: 'resolved', to } };
}

export function use<K extends Kind>(kind: K, to: DefinitionId): Use<K> {
  return { edge: edge(kind, to) };
}

export function one<K extends Kind>(
  id: DefinitionId,
  is: Defined<K>['is'],
  ...aliases: Defined<K>['aliases']
): Defined<K> {
  return { id, aliases, is };
}

/** A path by its text, or by its parts where it has variables, with what is said of it. */
export function path(
  template: string,
  item: DefinitionId,
  parts: readonly TemplatePart[] = address(template),
): NonNullable<Api['paths']>[number] {
  return { path: parts, item: use('path-item', item) };
}

/** A document that describes an API. */
export function describing(
  api: Partial<Api>,
  definitions: Partial<Definitions>,
  resources: readonly ResourceId[] = [DOCUMENT],
): Root {
  return {
    entry: { entry: 'api', api: { ...API, ...api } },
    definitions: { ...NO_DEFINITIONS, ...definitions },
    resources: resources.map((id) => ({ id, dynamicAnchors: NOTHING })),
    record: { written: [], places: [], closed: [], ignored: [], unsaid: [] },
  };
}

/** The one path and the one method of a fragment, down to its response. */
export function getAt(step: Step): {
  readonly item: DefinitionId;
  readonly get: DefinitionId;
  readonly ok: DefinitionId;
} {
  const GET: Step = { step: 'method', method: { method: 'get' } };
  return { item: at(step), get: at(step, GET), ok: at(step, GET, OK_ANSWER) };
}
