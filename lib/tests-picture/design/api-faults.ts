/**
 * Finds what an API, or a part of one, says twice, and what it says as if no format defined it.
 *
 * `root.ts` gives it what a document defines and what is said of its APIs.
 */

import { isDeepStrictEqual } from 'node:util';

import type { Api, Media, Operation, Response, Security, Server } from './boundary.js';
import { encodingsIn } from './boundary-faults.js';
import { KINDS, distinct } from './definition-faults.js';
import type { DefinitionId, Shape } from './model.js';
import { objectsIn } from './objects-in.js';
import { inOneOrder } from './order.js';
import { isFieldOf } from './slice/grammar/field-name.js';
import type { FieldsOf } from './slice/grammar/field-name.js';
import { repeatedHeaders } from './slice/headers.js';
import type { Extensions } from './types/extensions.js';
import type { Defined, Definitions, Filed } from './types/filed.js';
import type { Kind, PartKind } from './types/kind.js';
import type { Link } from './types/link.js';
import type { Scheme } from './types/scheme.js';
import type { FaultyPlace, ValueFault } from './value-fault.js';

type Is<K extends PartKind> = Defined<K>['is'];

/** The fields one object has that no format defines, by the name of the object. */
type Added = readonly [FieldsOf, Extensions];

/** What is in a list more than once, each said once. In one order, what is equal is side by side. */
function repeated<T>(list: readonly T[]): readonly T[] {
  const ordered = inOneOrder(list);
  return distinct(ordered.filter((one, at) => at > 0 && isDeepStrictEqual(one, ordered[at - 1])));
}

function pathsTwice({ paths = [] }: Api): readonly ValueFault[] {
  return repeated(paths.map(({ path }) => path)).map((path) => ({ fault: 'one path twice', path }));
}

function headersTwice(id: DefinitionId, { headers }: Response): readonly ValueFault[] {
  return repeatedHeaders([...headers.keys()]).map((name) => ({
    fault: 'one header twice',
    kind: 'response',
    id,
    steps: [{ step: 'header', name }],
  }));
}

function headersOfEncodingsTwice(id: DefinitionId, { encodings }: Media): readonly ValueFault[] {
  return encodingsIn(encodings).flatMap(({ one, steps }) =>
    repeatedHeaders([...one.headers.keys()]).map((name) => ({
      fault: 'one header twice' as const,
      kind: 'media' as const,
      id,
      steps: [...steps, { step: 'header' as const, name }],
    })),
  );
}

function schemesTwice(place: FaultyPlace, security: Security = []): readonly ValueFault[] {
  return security
    .flatMap((requirement) => repeated(requirement.map(({ scheme }) => scheme.target)))
    .map((scheme) => ({ fault: 'one scheme twice', scheme, in: place }));
}

function ofLink(link: Link | undefined): readonly Added[] {
  return link === undefined ? [] : [['external-documentation', link.extensions]];
}

function ofServers(servers: readonly Server[] = []): readonly Added[] {
  return servers.flatMap(({ extensions, variables }) => [
    ['server', extensions] as const,
    ...[...variables.values()].map((one) => ['server-variable', one.extensions] as const),
  ]);
}

function ofApi(api: Api): readonly Added[] {
  const { contact, licence } = api;
  return [
    ['openapi', api.extensions],
    ['info', api.informationExtensions],
    ['components', api.componentsExtensions],
    ['paths', api.pathsExtensions],
    ...(contact === undefined ? [] : [['contact', contact.extensions] as const]),
    ...(licence === undefined ? [] : [['license', licence.extensions] as const]),
    ...ofLink(api.more),
    ...ofServers(api.servers),
  ];
}

function ofOperation(operation: Operation): readonly Added[] {
  return [
    ['operation', operation.extensions],
    ['responses', operation.responsesExtensions],
    ...ofLink(operation.more),
    ...ofServers(operation.servers),
  ];
}

function ofScheme({ by, extensions }: Scheme): readonly Added[] {
  if (by.scheme !== 'oauth2') {
    return [['security-scheme', extensions]];
  }
  const { implicit, password, clientCredentials, authorisationCode, deviceAuthorisation } = by;
  return [
    ['security-scheme', extensions],
    ['oauth-flows', by.flowsExtensions],
    ...[implicit, password, clientCredentials, authorisationCode, deviceAuthorisation]
      .filter((flow) => flow !== undefined)
      .map((flow) => ['oauth-flow', flow.extensions] as const),
  ];
}

/** What is added to a part of each kind. A kind that is missing here does not compile. */
const ADDED: { readonly [K in PartKind]: (is: Is<K>) => readonly Added[] } = {
  'path-item': ({ extensions, servers }) => [['path-item', extensions], ...ofServers(servers)],
  operation: ofOperation,
  parameter: ({ extensions }) => [['parameter', extensions]],
  header: ({ extensions }) => [['header', extensions]],
  body: ({ extensions }) => [['request-body', extensions]],
  media: ({ extensions, encodings }) => [
    ['media-type', extensions],
    ...encodingsIn(encodings).map(({ one }) => ['encoding', one.extensions] as const),
  ],
  response: ({ extensions }) => [['response', extensions]],
  example: ({ extensions }) => [['example', extensions]],
  follow: ({ extensions, server }) => [['link', extensions], ...ofServers(server && [server])],
  callback: ({ extensions }) => [['callbacks', extensions]],
  scheme: ofScheme,
  tag: ({ extensions, more }) => [['tag', extensions], ...ofLink(more)],
};

type Saying = Extract<Shape, { readonly kind: 'said' }>;

function isSaid(value: object): value is Saying {
  return 'kind' in value && value.kind === 'said';
}

/** What is added to what is said of the shapes in a definition. Their own are keywords. */
function ofWords(is: object): readonly Added[] {
  return objectsIn(is)
    .filter(isSaid)
    .flatMap(({ said: { asXml, discriminator, more } }) => [
      ...(asXml === undefined ? [] : [['xml', asXml.extensions] as const]),
      ...(discriminator === undefined
        ? []
        : [['discriminator', discriminator.extensions] as const]),
      ...ofLink(more),
    ]);
}

function fieldsOnlyAdded(place: FaultyPlace, added: readonly Added[]): readonly ValueFault[] {
  return distinct(
    added.flatMap(([object, extensions]) =>
      [...extensions.keys()]
        .filter((name) => isFieldOf(object, name))
        .map((name) => ({ fault: 'field only added' as const, object, name, in: place })),
    ),
  );
}

function addedToParts<K extends PartKind>(filings: Definitions, of: K): readonly ValueFault[] {
  const filed: readonly Filed<K>[] = filings[of];
  return filed.flatMap(({ id, is }) =>
    is === undefined ? [] : fieldsOnlyAdded({ of, id }, ADDED[of](is)),
  );
}

function isPartKind(kind: Kind): kind is PartKind {
  return kind !== 'shape';
}

/** All that the APIs of a document, and their parts, say twice or only add. */
export function apiFaultsIn(filings: Definitions, apis: readonly Api[]): readonly ValueFault[] {
  return [
    ...apis.flatMap(pathsTwice),
    ...filings.response.flatMap(({ id, is }) => (is ? headersTwice(id, is) : [])),
    ...filings.media.flatMap(({ id, is }) => (is ? headersOfEncodingsTwice(id, is) : [])),
    ...apis.flatMap(({ security }) => schemesTwice({ of: 'api' }, security)),
    ...filings.operation.flatMap(({ id, is }) =>
      schemesTwice({ of: 'operation', id }, is?.security),
    ),
    ...apis.flatMap((api) => fieldsOnlyAdded({ of: 'api' }, ofApi(api))),
    ...Object.values(KINDS)
      .filter(isPartKind)
      .flatMap((kind) => addedToParts(filings, kind)),
    ...Object.values(KINDS).flatMap((of) =>
      filings[of].flatMap(({ id, is }) => (is ? fieldsOnlyAdded({ of, id }, ofWords(is)) : [])),
    ),
  ];
}
