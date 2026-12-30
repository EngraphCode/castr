/**
 * Reads an OpenAPI document into the model's root: what is said of the API, and at each
 * path its operations, with their parameters, bodies and responses.
 */

import type { ApiPath, Use } from '../../boundary.js';
import type { Method, TemplatePart } from '../../model.js';
import type { Root } from '../../root.js';
import type { Version } from '../../types/version.js';

import { readApi, readDocumentFields, readSecurity, readTagUsed } from './boundary-api.js';
import { kindOfPathsKey, printTemplate } from '../grammar/path-template.js';
import { readVersion } from '../grammar/version.js';
import { VERSIONS_3_1 } from '../openapi-versions.js';

import { readBody, readParameters, readResponses } from './boundary-operation.js';
import type { Parameters } from './boundary-operation.js';
import type { ReadShape } from './keywords.js';
import { NO_EXTENSIONS, Reading, membersOf } from './reading.js';
import type { Place } from './reading.js';
import { notRead, notYetBuilt } from './source.js';
import type { Read, SourceNode } from './source.js';

/** An operation and the method it is at. */
interface AtMethod {
  readonly method: Method;
  readonly node: SourceNode;
}

/** A path, and the operations at it that are asked for. */
interface AtPath {
  readonly address: string;
  readonly item: SourceNode;
  readonly operations: readonly AtMethod[];
}

/** What an operation has from its path: its variables, and the parameters given to all. */
interface FromPath {
  readonly variables: readonly string[];
  readonly parameters: Parameters;
}

/** Versions of the line the reader refuses. Any other is owed: no pattern is matched here. */
const VERSIONS_REFUSED: ReadonlySet<string> = new Set([
  '3.0.0',
  '3.0.1',
  '3.0.2',
  '3.0.3',
  '3.0.4',
]);

const METHODS: ReadonlyMap<string, Method> = new Map(
  (['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'] as const).map((method) => [
    method,
    { method },
  ]),
);

/** Every path of a document, with every operation at it. */
function pathsIn(paths: SourceNode | undefined): readonly AtPath[] {
  return [...membersOf(paths)].map(([address, item]) => ({
    address,
    item,
    operations: [...membersOf(item)].flatMap(([key, node]) => {
      const method = METHODS.get(key);
      return method === undefined ? [] : [{ method, node }];
    }),
  }));
}

function nameOf({ node }: AtMethod): string | undefined {
  const id = membersOf(node).get('operationId');
  return id?.kind === 'string' ? id.value : undefined;
}

function readPath(reading: Reading, { address, item, operations }: AtPath): ApiPath | undefined {
  const kind = kindOfPathsKey(address);
  if (kind === 'extension') {
    reading.owed(item, 'a field of the paths', address);
    return undefined;
  }
  if (kind === 'neither') {
    reading.invalid(item, 'a path does not start with /');
    return undefined;
  }
  const path = reading.template(item, address);
  if (path === undefined) {
    return undefined;
  }
  const place: Place = [{ step: 'path', path }];
  const { members, sound } = reading.fields(item, 'a path', ['parameters', ...METHODS.keys()]);
  const own = readParameters(reading, members.get('parameters'), place);
  const variables = path.flatMap((one) => (one.part === 'variable' ? [one.name] : []));
  refuseOthers(reading, own, variables);
  const from = { variables, parameters: { ...own, whole: own.whole && sound } };
  return {
    path,
    item: reading.define(item, 'path-item', place, {
      parameters: own.uses,
      operations: operations.map(({ method, node }) => ({
        method,
        operation: readOperationAt(reading, node, [...place, { step: 'method', method }], from),
      })),
      extensions: NO_EXTENSIONS,
    }),
  };
}

/** Refuses each parameter that is said to be in the path and is none of its variables. */
function refuseOthers(
  reading: Reading,
  { inPath }: Parameters,
  variables: readonly string[],
): void {
  for (const [name, at] of inPath) {
    if (!variables.includes(name)) {
      reading.invalid(at, 'the path has no variable of this name');
    }
  }
}

function readOperationAt(
  reading: Reading,
  node: SourceNode,
  place: Place,
  { variables, parameters: shared }: FromPath,
): Use<'operation'> {
  const fields = reading.fields(node, 'an operation', [
    'operationId',
    'summary',
    'description',
    'tags',
    'security',
    'parameters',
    'requestBody',
    'responses',
  ]);
  const { members } = fields;
  const name = members.get('operationId');
  const body = members.get('requestBody');
  const security = readSecurity(reading, members.get('security'));
  const responses = members.get('responses');
  const own = readParameters(reading, members.get('parameters'), place);
  refuseOthers(reading, own, variables);
  // One that was not read may be the one that is missing.
  const missing = variables.some((one) => !own.inPath.has(one) && !shared.inPath.has(one));
  if (missing && own.whole && shared.whole) {
    reading.invalid(node, 'a variable of the path has no parameter');
  }
  reading.leftUnsaid(place, 'deprecated', 'the text');
  return reading.define(node, 'operation', place, {
    ...(name === undefined ? {} : { name: reading.text(name) }),
    ...reading.words(fields),
    tags: reading.items(members.get('tags')).map((tag) => readTagUsed(reading, tag)),
    parameters: own.uses,
    ...(body === undefined ? {} : { body: readBody(reading, body, place) }),
    ...(responses === undefined ? {} : { responses: readResponses(reading, responses, place) }),
    callbacks: new Map(),
    responsesExtensions: NO_EXTENSIONS,
    deprecated: false,
    ...(security === undefined ? {} : { security }),
    extensions: NO_EXTENSIONS,
  });
}

/** Refuses each operation that has the name of one before it. */
function refuseSameNames(reading: Reading, paths: readonly AtPath[]): void {
  const names = new Set<string>();
  for (const operation of paths.flatMap((one) => one.operations)) {
    const name = nameOf(operation);
    if (name === undefined) {
      continue;
    }
    if (names.has(name)) {
      reading.invalid(operation.node, 'an operation has the name of another');
    }
    names.add(name);
  }
}

/**
 * The paths met so far, each under its parts one within another with its variables' names left
 * out, so that one is found without comparing it with each of the others.
 */
interface Met {
  readonly within: Map<string | undefined, Met>;
  isPath: boolean;
}

function nothingMet(): Met {
  return { within: new Map(), isPath: false };
}

/** Adds a path to those met, and says whether one was there that differs in no more than names. */
function isMet(met: Met, path: readonly TemplatePart[]): boolean {
  let at = met;
  for (const one of path) {
    const key = one.part === 'variable' ? undefined : one.text;
    const next = at.within.get(key) ?? nothingMet();
    at.within.set(key, next);
    at = next;
  }
  const was = at.isPath;
  at.isPath = true;
  return was;
}

/** Refuses each path that differs from one before it only in what its variables are called. */
function refuseSamePaths(
  reading: Reading,
  paths: readonly AtPath[],
  read: readonly ApiPath[],
): void {
  const met = nothingMet();
  for (const { path } of read.filter((one) => isMet(met, one.path))) {
    const address = printTemplate(path);
    const at = paths.find((one) => one.address === address);
    if (at !== undefined) {
      reading.invalid(at.item, 'a path is another with its variables renamed');
    }
  }
}

/** The version a document is in. Its refusal for that comes before any other. */
function versionOf(document: SourceNode): Read<Version> {
  const version = membersOf(document).get('openapi');
  if (version === undefined) {
    return notRead(document, 'version', 'the document states no version');
  }
  if (version.kind !== 'string') {
    return notRead(version, 'version', 'the version is not text');
  }
  if (VERSIONS_REFUSED.has(version.value)) {
    return notRead(version, 'version', version.value);
  }
  const parts = VERSIONS_3_1.has(version.value) ? readVersion(version.value) : undefined;
  return parts !== undefined
    ? { ok: true, value: parts }
    : notYetBuilt(version, 'a version of OpenAPI', version.value);
}

function readPaths(
  document: SourceNode,
  readShape: ReadShape,
  paths: readonly AtPath[],
): Read<Root> {
  const version = versionOf(document);
  if (!version.ok) {
    return version;
  }
  const reading = new Reading(readShape);
  reading.cameFrom(document, []);
  const fields = readDocumentFields(reading, document);
  const stated = fields.members.get('paths');
  // Refuses paths that are not an object: `paths` holds none of them.
  reading.members(stated);
  const said = readApi(reading, fields);
  refuseSameNames(reading, paths);
  const read = paths.flatMap((one) => readPath(reading, one) ?? []);
  refuseSamePaths(reading, paths, read);
  return reading.result(
    { entry: 'api', api: { ...said, ...(stated && { paths: read }) } },
    version.value,
  );
}

/**
 * Every operation of a document, with what is said of the API and the schemas, tags and
 * security schemes the document names. A schema is read by the function given, and a named
 * one is defined under its name in the document, where a reference to it points: `faultsIn`
 * finds one that points nowhere, and a caller asks it.
 */
export function readDocument(document: SourceNode, readShape: ReadShape): Read<Root> {
  return readPaths(document, readShape, pathsIn(membersOf(document).get('paths')));
}

/**
 * As `readDocument`, but of the operations only the one of a name. The others are not read.
 * A name no operation has is refused, where the document holds its paths.
 */
export function readOperation(
  document: SourceNode,
  name: string,
  readShape: ReadShape,
): Read<Root> {
  const paths = membersOf(document).get('paths');
  const found = pathsIn(paths).flatMap((path) => {
    const operations = path.operations.filter((one) => nameOf(one) === name);
    return operations.length === 0 ? [] : [{ ...path, operations }];
  });
  const version = versionOf(document);
  return found.length === 0 && version.ok
    ? notRead(paths ?? document, 'reference with no target', { says: 'no operation', name })
    : readPaths(document, readShape, found);
}
