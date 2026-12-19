/**
 * A prototype of the model's structure: the root that joins its two halves.
 *
 * `model.ts` holds shapes and `boundary.ts` holds an API's parts, and an edge of either
 * says only where its target is. Here one value holds a whole document: every edge of a
 * part says what kind of thing it points at, every kind has a list of its own, and an
 * edge whose target is not in the list of its kind is found. Nothing in `src` reads this.
 */

import { isDeepStrictEqual } from 'node:util';

import type {
  Api,
  Body,
  Boundaries,
  Carried,
  Media,
  Operation,
  Parameter,
  Part,
  PathItem,
  Response,
  Security,
  Use,
} from './boundary.js';
import type {
  AtLeastOne,
  ByKey,
  ByKind,
  Deciding,
  DefinitionId,
  Edge,
  MediaRange,
  Model,
  Resource,
  ResourceId,
  Shape,
  TemplatePart,
} from './model.js';
import { ANY } from './build.js';
import { positionsOf } from './positions.js';
import { isNamedEncoding } from './slice/grammar/content-encoding.js';
import { isDefinedByJsonSchema } from './slice/grammar/format-name.js';
import { isNamedMethod } from './slice/grammar/method.js';
import { printMediaType, readMediaType } from './slice/grammar/media-type.js';
import { readTemplate } from './slice/grammar/path-template.js';
import type { Documents } from './types/documents.js';
import type { Words } from './types/words.js';

/** The kinds of thing a document defines: a shape, or one of the kinds of part. */
export type Kind = 'shape' | Part['part'];

/**
 * An edge that says what kind of thing it points at.
 *
 * The limit: an edge inside a `Shape` is a plain `Edge`, because a shape refers only to
 * shapes and its place says so. The compiler therefore refuses an edge of the wrong kind
 * in every part and not inside a shape, where `danglingEdges` finds it.
 */
export interface EdgeTo<K extends Kind> extends Edge {
  readonly kind: K;
}

/** A use of a part of one kind. */
export interface UseOf<K extends Kind> extends Use {
  readonly edge: EdgeTo<K>;
  /** What is said beside a reference to a path's item is an item of its own, with a `from`. */
  readonly instead?: K extends 'path-item' ? never : Words;
}

type UsesByName<K extends Kind> = ReadonlyMap<string, UseOf<K>>;

/** What `boundary.ts` says a part of one kind is, before its edges say their kinds. */
type Stated<K extends Part['part']> = Extract<Part, { readonly part: K }>['is'];

type StatedRequired = Security[number][number];

interface RootRequired extends StatedRequired {
  readonly scheme: EdgeTo<'scheme'>;
}

/** `Security`, its edges each to a scheme. */
type RootSecurity = readonly (readonly RootRequired[])[];

type StatedContent = Body['content'][number];

/**
 * One entry of a body's or a response's content. A writer keys it by the text its media
 * type prints as.
 */
export interface RootContent extends StatedContent {
  readonly media: UseOf<'media'>;
}

interface CarriedByMedia extends Extract<Carried, { readonly by: 'media' }> {
  readonly media: UseOf<'media'>;
}

export type RootCarried = Extract<Carried, { readonly by: 'shape' }> | CarriedByMedia;

interface RootParameter extends Parameter {
  readonly carried: RootCarried;
  readonly examples: UsesByName<'example'>;
}

export interface RootHeader extends Stated<'header'> {
  readonly carried: RootCarried;
  readonly examples: UsesByName<'example'>;
}

type StatedEncodings = NonNullable<Media['encodings']>;
type StatedEncoding = Extract<StatedEncodings, { readonly by: 'position' }>['positions'][number];

interface RootEncoding extends StatedEncoding {
  readonly headers: UsesByName<'header'>;
  readonly within?: RootEncodings;
}

interface EncodingsByName extends Extract<StatedEncodings, { readonly by: 'name' }> {
  readonly names: ReadonlyMap<string, RootEncoding>;
}

interface EncodingsByPosition extends Extract<StatedEncodings, { readonly by: 'position' }> {
  readonly positions: readonly RootEncoding[];
  readonly after?: RootEncoding;
}

type RootEncodings = EncodingsByName | EncodingsByPosition;

export interface RootMedia extends Media {
  readonly encodings?: RootEncodings;
  readonly examples: UsesByName<'example'>;
}

interface RootBody extends Body {
  readonly content: readonly RootContent[];
}

interface RootResponse extends Response {
  readonly headers: UsesByName<'header'>;
  readonly content: readonly RootContent[];
  readonly follows: UsesByName<'follow'>;
}

interface RootFollow extends Stated<'follow'> {
  readonly operation: EdgeTo<'operation'>;
}

type StatedCall = Stated<'callback'>['calls'][number];

interface RootCall extends StatedCall {
  readonly item: UseOf<'path-item'>;
}

interface RootCallback extends Stated<'callback'> {
  readonly calls: readonly RootCall[];
}

interface RootTag extends Stated<'tag'> {
  readonly parent?: EdgeTo<'tag'>;
}

type StatedResponse = NonNullable<Operation['responses']>[number];

interface ResponseOn extends StatedResponse {
  readonly response: UseOf<'response'>;
}

export interface RootOperation extends Operation {
  readonly tags: readonly EdgeTo<'tag'>[];
  readonly parameters: readonly UseOf<'parameter'>[];
  readonly body?: UseOf<'body'>;
  readonly responses?: readonly ResponseOn[];
  readonly callbacks: UsesByName<'callback'>;
  readonly security?: RootSecurity;
}

type StatedOperation = PathItem['operations'][number];

interface OperationAt extends StatedOperation {
  readonly operation: UseOf<'operation'>;
}

interface RootPathItem extends PathItem {
  readonly from?: EdgeTo<'path-item'>;
  readonly parameters: readonly UseOf<'parameter'>[];
  readonly operations: readonly OperationAt[];
}

/** What is held of each kind of thing. An example and a scheme hold no edge. */
interface Held {
  readonly shape: Shape;
  readonly 'path-item': RootPathItem;
  readonly operation: RootOperation;
  readonly parameter: RootParameter;
  readonly header: RootHeader;
  readonly body: RootBody;
  readonly media: RootMedia;
  readonly response: RootResponse;
  readonly example: Stated<'example'>;
  readonly follow: RootFollow;
  readonly callback: RootCallback;
  readonly scheme: Stated<'scheme'>;
  readonly tag: RootTag;
}

/**
 * One thing a document defines, by where it is. `Defined<'parameter'>['is']` names what is
 * held of a parameter, and so for each kind.
 */
export interface Defined<K extends Kind> {
  readonly id: DefinitionId;
  /** Names its sources gave it; each resolves to this one definition. */
  readonly aliases: readonly string[];
  readonly is: Held[K];
}

/**
 * A list for each kind, empty where a document defines none. It is a list because an
 * identity is a value and not a key: `definitionAt` finds one by what it says.
 */
export type Definitions = { readonly [K in Kind]: readonly Defined<K>[] };

type StatedPath = NonNullable<Api['paths']>[number];

/** One path of an API. */
export interface RootPath extends StatedPath {
  /** The path's own text, which a writer keys the path by. `path` is its parts. */
  readonly template: string;
  readonly item: UseOf<'path-item'>;
}

export interface RootApi extends Api {
  readonly security: RootSecurity;
  readonly tags: readonly UseOf<'tag'>[];
  readonly paths?: readonly RootPath[];
  readonly webhooks: UsesByName<'path-item'>;
}

/** Where a document is entered: the shape a value is read against, or an API. */
type Entry =
  | { readonly entry: 'shape'; readonly at: DefinitionId }
  | { readonly entry: 'api'; readonly api: RootApi };

type SeveralDocuments = Extract<Documents, { readonly made: 'of several' }>;
type StatedOther = SeveralDocuments['others'][number];

interface RootOtherDocument extends StatedOther {
  readonly says?: RootApi;
}

interface RootSeveralDocuments extends SeveralDocuments {
  readonly others: AtLeastOne<RootOtherDocument>;
}

type RootDocuments = Extract<Documents, { readonly made: 'of one' }> | RootSeveralDocuments;

/** A whole document. */
export interface Root {
  readonly entry: Entry;
  readonly definitions: Definitions;
  readonly resources: readonly Resource[];
  /** The documents it was made of. Absent where it is one, got at no known address. */
  readonly documents?: RootDocuments;
  /**
   * What was read beside the meaning. Two documents equal in all else are one value,
   * whatever their records say.
   */
  readonly record: Model['record'] & Boundaries['record'];
}

/** A target no list of its kind holds. */
export interface Dangling {
  readonly kind: Kind;
  readonly to: DefinitionId;
}

/** The definition of one kind at one place, if the document holds it. */
export function definitionAt<K extends Kind>(
  root: Root,
  kind: K,
  id: DefinitionId,
): Defined<K> | undefined {
  const held: readonly Defined<K>[] = root.definitions[kind];
  const [first] = positionsOf(held, id);
  return first === undefined ? undefined : held[first];
}

function isEdge(value: object): value is Edge {
  return 'target' in value;
}

function saysItsKind(edge: Edge): edge is EdgeTo<Kind> {
  return 'kind' in edge;
}

function isReference(value: object): value is { readonly edge: Edge } {
  return (
    'edge' in value &&
    'kind' in value &&
    (value.kind === 'reference' || value.kind === 'reference-in-scope')
  );
}

/** Where an edge points, and all that the rest of what is said of it points at. */
function pointsAt(kind: Kind, { target, ...others }: Edge): readonly Dangling[] {
  const own = target.state === 'resolved' ? [{ kind, to: target.to }] : [];
  return [...own, ...targetsIn(others)];
}

/** What any value holds, so that a fact added to the model is gone through unnamed. */
function membersOf(value: object): readonly unknown[] {
  return value instanceof Map || value instanceof Set ? [...value.values()] : Object.values(value);
}

/**
 * The target of every resolved edge anywhere in a value. An edge of a shape is to a
 * shape, whatever else it says; any other edge must say its kind, and one that does not
 * is an error and never passed over.
 */
function targetsIn(value: unknown): readonly Dangling[] {
  if (typeof value !== 'object' || value === null) {
    return [];
  }
  if (isReference(value)) {
    const { edge, ...others } = value;
    return [...pointsAt('shape', edge), ...targetsIn(others)];
  }
  if (!isEdge(value)) {
    return membersOf(value).flatMap((member) => targetsIn(member));
  }
  if (!saysItsKind(value)) {
    throw new Error('an edge of a part does not say what kind of thing it points at');
  }
  return pointsAt(value.kind, value);
}

/**
 * Every resolved edge whose target the list of its kind does not hold, the entry
 * included. An edge that is undeclared or ambiguous says so itself and is not here.
 */
export function danglingEdges(root: Root): readonly Dangling[] {
  const { entry, definitions, documents } = root;
  const entered: readonly Dangling[] =
    entry.entry === 'shape' ? [{ kind: 'shape', to: entry.at }] : targetsIn(entry.api);
  return [...entered, ...targetsIn(documents), ...targetsIn(definitions)].filter(
    ({ kind, to }) => definitionAt(root, kind, to) === undefined,
  );
}

/** A way in which a document does not hold together, which its type cannot refuse. */
type Fault =
  | (Dangling & { readonly fault: 'dangling' })
  | { readonly fault: 'defined twice'; readonly kind: Kind; readonly id: DefinitionId }
  | {
      readonly fault: 'anchor of nothing';
      readonly resource: ResourceId;
      readonly anchor: string;
      readonly to: DefinitionId;
    }
  | { readonly fault: 'resource not held'; readonly resource: ResourceId }
  | { readonly fault: 'one document twice'; readonly resource: ResourceId }
  | {
      readonly fault: 'template of another path';
      readonly template: string;
      readonly path: readonly TemplatePart[];
    }
  | {
      readonly fault: 'template of another server';
      readonly template: string;
      readonly address: readonly TemplatePart[];
    }
  | { readonly fault: 'no media type'; readonly range: MediaRange }
  /** A string holds content of one media type, and not of a range of them. */
  | { readonly fault: 'content of a range'; readonly range: MediaRange }
  | {
      /** A field says whether its key must be present, and a second list says it again. */
      readonly fault: 'required beside its field';
      readonly kind: Kind;
      readonly id: DefinitionId;
      readonly key: string;
    }
  /** A path's item that only takes in another, where a use of the other says the same. */
  | { readonly fault: 'nothing beside another item'; readonly id: DefinitionId }
  /** A path's item that takes itself in, by way of others or at once. */
  | { readonly fault: 'takes itself in'; readonly id: DefinitionId }
  | { readonly fault: 'fields of no paths' }
  | { readonly fault: 'fields of no responses'; readonly id: DefinitionId }
  | {
      readonly fault: 'an example beside named ones';
      readonly kind: 'parameter' | 'header' | 'media';
      readonly id: DefinitionId;
    }
  | {
      /** A key decides between branches, and one value of it chooses two of them. */
      readonly fault: 'chosen twice';
      readonly kind: Kind;
      readonly id: DefinitionId;
      readonly key: string;
      readonly on: Deciding;
    }
  | {
      /** A name for an entry of a list of values, and the value is not in the list. */
      readonly fault: 'names no entry';
      readonly kind: Kind;
      readonly id: DefinitionId;
      readonly name: string;
    }
  | {
      /** A length or a count says how many, and no number below 0 does. */
      readonly fault: 'count below none';
      readonly kind: Kind;
      readonly id: DefinitionId;
      readonly count: bigint;
    }
  | {
      /** A path has it under the formats' own name for it, or under this token: two values. */
      readonly fault: 'method by another name';
      readonly id: DefinitionId;
      readonly token: string;
    }
  | {
      /** The same of a way to write bytes as text, which the RFCs name. */
      readonly fault: 'encoding by another name';
      readonly kind: Kind;
      readonly id: DefinitionId;
      readonly token: string;
    }
  | {
      /** The name of a format that JSON Schema defines of a string the shape takes, only said. */
      readonly fault: 'format only said';
      readonly kind: Kind;
      readonly id: DefinitionId;
      readonly name: string;
    };

type ChosenTwice = Extract<Fault, { readonly fault: 'chosen twice' }>;

function distinct<T>(list: readonly T[]): readonly T[] {
  return list.filter(
    (one, index) => list.findIndex((other) => isDeepStrictEqual(one, other)) === index,
  );
}

/** Every kind. One that is missing here does not compile. */
const KINDS: { readonly [K in Kind]: K } = {
  shape: 'shape',
  'path-item': 'path-item',
  operation: 'operation',
  parameter: 'parameter',
  header: 'header',
  body: 'body',
  media: 'media',
  response: 'response',
  example: 'example',
  follow: 'follow',
  callback: 'callback',
  scheme: 'scheme',
  tag: 'tag',
};

/** Each kind and identity that more than one definition has, said once. */
function definedTwice({ definitions }: Root): readonly Fault[] {
  return Object.values(KINDS).flatMap((kind) => {
    const held: readonly Defined<Kind>[] = definitions[kind];
    return held
      .filter(({ id }, position) => positionsOf(held, id)[1] === position)
      .map(({ id }) => ({ fault: 'defined twice' as const, kind, id }));
  });
}

function anchorsOfNothing(root: Root): readonly Fault[] {
  return root.resources.flatMap(({ id, dynamicAnchors }) =>
    [...dynamicAnchors].flatMap(([anchor, to]) =>
      definitionAt(root, 'shape', to) === undefined
        ? [{ fault: 'anchor of nothing' as const, resource: id, anchor, to }]
        : [],
    ),
  );
}

/** Every document that is spoken of, the entry first. */
function documentsOf({ documents }: Root): readonly ResourceId[] {
  if (documents === undefined) {
    return [];
  }
  const others = documents.made === 'of several' ? documents.others : [];
  return [documents.entry, ...others].map(({ is }) => is);
}

function documentsTwice(root: Root): readonly Fault[] {
  const all = documentsOf(root);
  const again = all.filter(
    (one, index) => all.findIndex((other) => isDeepStrictEqual(one, other)) < index,
  );
  return distinct(again).map((resource) => ({ fault: 'one document twice', resource }));
}

function resourcesNotHeld(root: Root): readonly Fault[] {
  const used = distinct([
    ...Object.values(KINDS).flatMap((kind) => root.definitions[kind].map(({ id }) => id.resource)),
    ...documentsOf(root),
  ]);
  return used
    .filter((resource) => !root.resources.some(({ id }) => isDeepStrictEqual(id, resource)))
    .map((resource) => ({ fault: 'resource not held', resource }));
}

/** What is said of an API: of the one described, and by each document that is not the entry. */
function apisOf({ entry, documents }: Root): readonly RootApi[] {
  const others = documents?.made === 'of several' ? documents.others : [];
  return [
    ...(entry.entry === 'api' ? [entry.api] : []),
    ...others.flatMap(({ says }) => (says === undefined ? [] : [says])),
  ];
}

/** The paths whose own text does not read as their parts. */
function templatesOfOthers(root: Root): readonly Fault[] {
  return apisOf(root)
    .flatMap(({ paths }) => paths ?? [])
    .filter(({ template, path }) => !readsAs(template, path))
    .map(({ template, path }) => ({ fault: 'template of another path', template, path }));
}

/** The servers whose own text does not read as their parts, wherever they are stated. */
function serversOfOthers(root: Root): readonly Fault[] {
  const { definitions } = root;
  const stated = [
    ...apisOf(root).flatMap(({ servers }) => servers),
    ...definitions['path-item'].flatMap(({ is }) => is.servers ?? []),
    ...definitions.operation.flatMap(({ is }) => is.servers ?? []),
  ];
  return stated
    .filter(({ template, address }) => !readsAs(template, address))
    .map(({ template, address }) => ({ fault: 'template of another server', template, address }));
}

type Saying = Extract<Shape, { readonly kind: 'said' }>;

function isSaid(value: object): value is Saying {
  return 'kind' in value && value.kind === 'said';
}

/** Every shape of which something is said, at any depth of a value. */
function sayingsIn(value: unknown): readonly Saying[] {
  if (typeof value !== 'object' || value === null) {
    return [];
  }
  const own = isSaid(value) ? [value] : [];
  return [...own, ...membersOf(value).flatMap((member) => sayingsIn(member))];
}

/** The media types said of what strings hold, at any depth of a value. */
function typesOfContentIn(value: unknown): readonly MediaRange[] {
  if (typeof value !== 'object' || value === null) {
    return [];
  }
  const type = isSaid(value) ? value.said.content?.media?.type : undefined;
  return [
    ...(type === undefined ? [] : [type]),
    ...membersOf(value).flatMap((member) => typesOfContentIn(member)),
  ];
}

function contentsOfRanges({ definitions }: Root): readonly Fault[] {
  return typesOfContentIn(definitions)
    .filter(({ type, subtype }) => type === '*' || subtype === '*')
    .map((range) => ({ fault: 'content of a range', range }));
}

/** Whether no text has the parts of a media type. */
function isOfNoText(range: MediaRange): boolean {
  const read = readMediaType(printMediaType(range));
  return !read.ok || !isDeepStrictEqual(read.value, range);
}

/** The media types, of a content, of what carries a value or of a string, whose parts no text has. */
function rangesOfNothing({ definitions }: Root): readonly Fault[] {
  const { body, response, parameter, header } = definitions;
  const carried = [...parameter, ...header].map(({ is }) => is.carried);
  return [
    ...[...body, ...response].flatMap(({ is }) => is.content),
    ...carried.filter((one) => one.by === 'media'),
    ...typesOfContentIn(definitions).map((range) => ({ range })),
  ]
    .filter(({ range }) => isOfNoText(range))
    .map(({ range }) => ({ fault: 'no media type', range }));
}

function isByKind(value: object): value is { readonly kinds: ByKind } {
  return 'kinds' in value && 'kind' in value && value.kind === 'by-kind';
}

/** All that is said by kind, at any depth of a value. */
function kindsIn(value: unknown): readonly ByKind[] {
  if (typeof value !== 'object' || value === null) {
    return [];
  }
  const own = isByKind(value) ? [value.kinds] : [];
  return [...own, ...membersOf(value).flatMap((member) => kindsIn(member))];
}

/** The keys that an object says twice must be present. */
function requiredTwice({ object: part }: ByKind): readonly string[] {
  return part === undefined || part === 'any'
    ? []
    : [...(part.required ?? [])].filter((key) => part.fields?.has(key) === true);
}

/** Every count of characters, items or keys that is below 0. */
function belowNone({ string, array, object }: ByKind): readonly bigint[] {
  const ranges = [
    ...(string === undefined || string === 'any' ? [] : [string.length]),
    ...(array === undefined || array === 'any' ? [] : [array.length, array.contains]),
    ...(object === undefined || object === 'any' ? [] : [object.count]),
  ];
  return ranges
    .flatMap((range) => [range?.least, range?.most])
    .filter((count) => count !== undefined)
    .filter((count) => count < 0n);
}

/** The faults of what is said by kind, anywhere in a definition. */
function faultsByKind({ definitions }: Root): readonly Fault[] {
  return Object.values(KINDS).flatMap((kind) =>
    definitions[kind].flatMap(({ id, is }): readonly Fault[] => {
      const said = kindsIn(is);
      return [
        ...distinct(said.flatMap(requiredTwice)).map((key) => ({
          fault: 'required beside its field' as const,
          kind,
          id,
          key,
        })),
        ...distinct(said.flatMap(belowNone)).map((count) => ({
          fault: 'count below none' as const,
          kind,
          id,
          count,
        })),
      ];
    }),
  );
}

/** The methods a path holds as tokens of their own that the formats name. */
function methodsByOtherNames({ definitions }: Root): readonly Fault[] {
  return definitions['path-item'].flatMap(({ id, is }) =>
    is.operations.flatMap(({ method }) =>
      method.method === 'other' && isNamedMethod(method.token)
        ? [{ fault: 'method by another name' as const, id, token: method.token }]
        : [],
    ),
  );
}

/** What is said of a content's encoding under a token of its own that the RFCs name. */
function encodingByAnotherName({ said }: Saying): readonly string[] {
  const written = said.content?.written;
  return written?.encoding === 'other' && isNamedEncoding(written.token) ? [written.token] : [];
}

/** What a shape says by kind, under what is said of it and a value for its absence. */
function kindsUnder(shape: Shape): ByKind {
  if (shape.kind === 'said' || shape.kind === 'absent-becomes') {
    return kindsUnder(shape.of);
  }
  if (shape.kind === 'every') {
    return ANY;
  }
  return shape.kind === 'by-kind' ? shape.kinds : {};
}

/**
 * The name of a format that JSON Schema itself defines, said of a shape that accepts strings. It
 * decides something of them in every source, and is held by that kind. A name only a registry
 * gives a meaning is in its place, for a schema that stands alone means nothing by it: that a
 * reader of OpenAPI gives it its meaning is for that reader to show. So is a name said of a
 * shape that takes no string, or does not say its values by kind.
 */
function formatOnlySaid({ said: { format }, of }: Saying): readonly string[] {
  const { string } = kindsUnder(of);
  return format !== undefined && string !== undefined && isDefinedByJsonSchema(format)
    ? [format]
    : [];
}

/** The faults of what is said of shapes, anywhere in a definition. */
function faultsOfWords({ definitions }: Root): readonly Fault[] {
  return Object.values(KINDS).flatMap((kind) =>
    definitions[kind].flatMap(({ id, is }): readonly Fault[] => {
      const sayings = sayingsIn(is);
      return [
        ...distinct(sayings.flatMap(encodingByAnotherName)).map((token) => ({
          fault: 'encoding by another name' as const,
          kind,
          id,
          token,
        })),
        ...distinct(sayings.flatMap(formatOnlySaid)).map((name) => ({
          fault: 'format only said' as const,
          kind,
          id,
          name,
        })),
      ];
    }),
  );
}

function nothingBeside({ definitions }: Root): readonly Fault[] {
  return definitions['path-item']
    .filter(({ is: { from, ...own } }) => from !== undefined && Object.values(own).every(isEmpty))
    .map(({ id }) => ({ fault: 'nothing beside another item', id }));
}

/** Fields given among paths, or among responses, where none of either is stated. */
function fieldsOfNothing(root: Root): readonly Fault[] {
  const ofPaths = apisOf(root).some(
    ({ paths, pathsExtensions }) => paths === undefined && pathsExtensions.size > 0,
  );
  return [
    ...(ofPaths ? [{ fault: 'fields of no paths' as const }] : []),
    ...root.definitions.operation
      .filter(({ is }) => is.responses === undefined && is.responsesExtensions.size > 0)
      .map(({ id }) => ({ fault: 'fields of no responses' as const, id })),
  ];
}

/** One example without a name, beside named ones. The formats allow one or the other. */
function examplesTwice({ definitions }: Root): readonly Fault[] {
  return (['parameter', 'header', 'media'] as const).flatMap((kind) =>
    definitions[kind]
      .filter(({ is }) => is.example !== undefined && is.examples.size > 0)
      .map(({ id }) => ({ fault: 'an example beside named ones' as const, kind, id })),
  );
}

function takenIn(root: Root, item: Defined<'path-item'>): Defined<'path-item'> | undefined {
  const target = item.is.from?.target;
  return target?.state === 'resolved' ? definitionAt(root, 'path-item', target.to) : undefined;
}

function takesItselfIn(root: Root): readonly Fault[] {
  return root.definitions['path-item']
    .filter((item) => {
      const met = new Set<Defined<'path-item'>>();
      let next = takenIn(root, item);
      while (next !== undefined && !met.has(next)) {
        met.add(next);
        next = takenIn(root, next);
      }
      return met.has(item);
    })
    .map(({ id }) => ({ fault: 'takes itself in', id }));
}

function isEmpty(value: unknown): boolean {
  return (
    value === undefined ||
    (value instanceof Map && value.size === 0) ||
    (Array.isArray(value) && value.length === 0)
  );
}

function isByKey(value: object): value is ByKey {
  return 'kind' in value && value.kind === 'by-key';
}

/** What chooses two branches of a choice decided by a key, at any depth of a value. */
function chosenTwiceIn(value: unknown): readonly Pick<ChosenTwice, 'key' | 'on'>[] {
  if (typeof value !== 'object' || value === null) {
    return [];
  }
  const all = isByKey(value) ? value.branches.flatMap(({ on }) => on) : [];
  const again = all.filter(
    (one, index) => all.findIndex((other) => isDeepStrictEqual(one, other)) !== index,
  );
  const own = isByKey(value) ? distinct(again).map((on) => ({ key: value.key, on })) : [];
  return [...own, ...membersOf(value).flatMap((member) => chosenTwiceIn(member))];
}

function chosenTwice({ definitions }: Root): readonly Fault[] {
  return Object.values(KINDS).flatMap((kind) =>
    definitions[kind].flatMap(({ id, is }) =>
      distinct(chosenTwiceIn(is)).map((one) => ({
        fault: 'chosen twice' as const,
        kind,
        id,
        ...one,
      })),
    ),
  );
}

/** The names given to values that the shape they are said of does not list, at any depth. */
function namesOfNothingIn(value: unknown): readonly string[] {
  if (typeof value !== 'object' || value === null) {
    return [];
  }
  const own = isSaid(value) ? namesOfNothing(value) : [];
  return [...own, ...membersOf(value).flatMap((member) => namesOfNothingIn(member))];
}

function namesOfNothing({
  said,
  of,
}: Extract<Shape, { readonly kind: 'said' }>): readonly string[] {
  const shape = of.kind === 'absent-becomes' ? of.of : of;
  const listed = shape.kind === 'values' ? shape.values : [];
  return [...(said.entryNames ?? [])]
    .filter(([, named]) => !listed.some((one) => isDeepStrictEqual(one, named)))
    .map(([name]) => name);
}

function entriesNotListed({ definitions }: Root): readonly Fault[] {
  return Object.values(KINDS).flatMap((kind) =>
    definitions[kind].flatMap(({ id, is }) =>
      distinct(namesOfNothingIn(is)).map((name) => ({
        fault: 'names no entry' as const,
        kind,
        id,
        name,
      })),
    ),
  );
}

function readsAs(template: string, parts: readonly TemplatePart[]): boolean {
  const read = readTemplate(template);
  return read.ok && isDeepStrictEqual(read.value.path, parts);
}

/**
 * Every way in which a document does not hold together. A reader's caller asks this before
 * it relies on the document.
 */
export function faultsIn(root: Root): readonly Fault[] {
  return [
    ...danglingEdges(root).map((edge) => ({ fault: 'dangling' as const, ...edge })),
    ...definedTwice(root),
    ...anchorsOfNothing(root),
    ...resourcesNotHeld(root),
    ...documentsTwice(root),
    ...templatesOfOthers(root),
    ...serversOfOthers(root),
    ...rangesOfNothing(root),
    ...contentsOfRanges(root),
    ...faultsByKind(root),
    ...methodsByOtherNames(root),
    ...faultsOfWords(root),
    ...nothingBeside(root),
    ...takesItselfIn(root),
    ...fieldsOfNothing(root),
    ...examplesTwice(root),
    ...chosenTwice(root),
    ...entriesNotListed(root),
  ];
}
