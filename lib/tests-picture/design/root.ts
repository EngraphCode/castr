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
  HavingOne,
  MediaRange,
  Model,
  Resource,
  Shape,
  TemplatePart,
} from './model.js';
import { ANY } from './build.js';
import { boundaryFaultsIn, serversOf } from './boundary-faults.js';
import { KINDS, comesBack, definitionFaultsIn, distinct } from './definition-faults.js';
import type { DefinitionFault } from './definition-fault.js';
import { positionsOf } from './positions.js';
import { isNamedEncoding } from './slice/grammar/content-encoding.js';
import { isDefinedByJsonSchema } from './slice/grammar/format-name.js';
import { isKeywordOfJsonSchema } from './slice/grammar/keyword-name.js';
import { isNamedMethod } from './slice/grammar/method.js';
import { printMediaType, readMediaType } from './slice/grammar/media-type.js';
import { printTemplate, readTemplate } from './slice/grammar/path-template.js';
import type { Alias } from './types/alias.js';
import type { Documents } from './types/documents.js';
import type { PartFault } from './part-fault.js';
import type { Reusable } from './types/part.js';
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
  readonly instead?: K extends keyof WordsAtUse ? HavingOne<WordsAtUse[K]> : never;
}

/**
 * The kinds of part that words at a use can replace words of, and those words. A summary given
 * where the part itself can have none has no effect, and any other kind is used without words.
 */
interface WordsAtUse {
  readonly response: Words;
  readonly example: Words;
  readonly parameter: Pick<Words, 'description'>;
  readonly header: Pick<Words, 'description'>;
  readonly body: Pick<Words, 'description'>;
  readonly follow: Pick<Words, 'description'>;
  readonly scheme: Pick<Words, 'description'>;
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

/** An operation and a tag have one name, which is said in what they are. */
type AliasOf<K extends Kind> = K extends 'operation' | 'tag'
  ? never
  : K extends 'shape'
    ? Alias
    : Extract<Alias, { readonly kind: 'component' }>;

/**
 * One thing a document defines, by where it is. `Defined<'parameter'>['is']` names what is
 * held of a parameter, and so for each kind.
 */
export interface Defined<K extends Kind> {
  readonly id: DefinitionId;
  /** Other names its sources gave it; each resolves to this one definition. */
  readonly aliases: readonly AliasOf<K>[];
  readonly is: Held[K];
}

/**
 * A use of a part that stands where a part is defined, with words of its own. Whatever uses
 * it has the part, by these words: they are its own, and the part's stay as they are.
 */
export interface Reused<K extends Kind> {
  readonly id: DefinitionId;
  readonly aliases: readonly AliasOf<K>[];
  readonly uses: UseOf<K>;
}

/** What is defined at one place: a thing, or a use of one where its kind has such uses. */
export type Filed<K extends Kind> = Defined<K> | (K extends Reusable ? Reused<K> : never);

/** Whether what is defined is the thing itself, and not a use of another. */
export function isPart<K extends Kind>(one: Defined<K> | Reused<K>): one is Defined<K> {
  return 'is' in one;
}

/** The things themselves among what is defined, with no use of one. */
export function partsOf<K extends Kind>(
  filed: readonly (Defined<K> | Reused<K>)[],
): readonly Defined<K>[] {
  return filed.filter(isPart);
}

/**
 * A list for each kind, empty where a document defines none. It is a list because an
 * identity is a value and not a key: `definitionAt` finds one by what it says.
 */
export type Definitions = { readonly [K in Kind]: readonly Filed<K>[] };

type StatedPath = NonNullable<Api['paths']>[number];

/** One path of an API. */
export interface RootPath extends StatedPath {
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
): Filed<K> | undefined {
  const held: readonly Filed<K>[] = root.definitions[kind];
  const [first] = positionsOf(held, id);
  return first === undefined ? undefined : held[first];
}

/** The part of one kind at one place. A use filed there, or nothing, is no part. */
export function partAt<K extends Kind>(
  root: Root,
  kind: K,
  id: DefinitionId,
): Defined<K> | undefined {
  const found: Defined<K> | Reused<K> | undefined = definitionAt(root, kind, id);
  return found !== undefined && isPart(found) ? found : undefined;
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
  | DefinitionFault
  | PartFault
  | (Dangling & { readonly fault: 'dangling' })
  /** Parts that no text reads as: a path's, and those of where a server is. */
  | { readonly fault: 'no path'; readonly path: readonly TemplatePart[] }
  | { readonly fault: 'no address'; readonly address: readonly TemplatePart[] }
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
    }
  | {
      /** A keyword of JSON Schema among those no format defines: it has a place of its own. */
      readonly fault: 'keyword only said';
      readonly kind: Kind;
      readonly id: DefinitionId;
      readonly name: string;
    };

type ChosenTwice = Extract<Fault, { readonly fault: 'chosen twice' }>;

/** What is said of an API: of the one described, and by each document that is not the entry. */
function apisOf({ entry, documents }: Root): readonly RootApi[] {
  const others = documents?.made === 'of several' ? documents.others : [];
  return [
    ...(entry.entry === 'api' ? [entry.api] : []),
    ...others.flatMap(({ says }) => (says === undefined ? [] : [says])),
  ];
}

/** The paths whose parts no text reads as. */
function pathsOfNoText(root: Root): readonly Fault[] {
  return apisOf(root)
    .flatMap(({ paths }) => paths ?? [])
    .filter(({ path }) => !isRead(path))
    .map(({ path }) => ({ fault: 'no path', path }));
}

/** The servers whose address no text reads as, wherever they are stated. */
function serversOfNoText(root: Root): readonly Fault[] {
  return serversOf(root.definitions, apisOf(root))
    .filter(({ address }) => !isRead(address))
    .map(({ address }) => ({ fault: 'no address', address }));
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
  const carried = [...partsOf(parameter), ...partsOf(header)].map(({ is }) => is.carried);
  return [
    ...[...partsOf(body), ...partsOf(response)].flatMap(({ is }) => is.content),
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
    partsOf<Kind>(definitions[kind]).flatMap(({ id, is }): readonly Fault[] => {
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

/**
 * The keywords JSON Schema itself defines that are said as if nobody did. There they decide
 * nothing, as `minimum` in the metadata of a Zod schema does, and once written they would.
 */
function keywordsOnlySaid({ said: { extensions } }: Saying): readonly string[] {
  return [...(extensions?.keys() ?? [])].filter(isKeywordOfJsonSchema);
}

/** The faults of what is said of shapes, anywhere in a definition. */
function faultsOfWords({ definitions }: Root): readonly Fault[] {
  return Object.values(KINDS).flatMap((kind) =>
    partsOf<Kind>(definitions[kind]).flatMap(({ id, is }): readonly Fault[] => {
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
        ...distinct(sayings.flatMap(keywordsOnlySaid)).map((name) => ({
          fault: 'keyword only said' as const,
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
    partsOf<'parameter' | 'header' | 'media'>(definitions[kind])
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
    .filter((item) => comesBack(item, (from) => takenIn(root, from)))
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
    partsOf<Kind>(definitions[kind]).flatMap(({ id, is }) =>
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
    partsOf<Kind>(definitions[kind]).flatMap(({ id, is }) =>
      distinct(namesOfNothingIn(is)).map((name) => ({
        fault: 'names no entry' as const,
        kind,
        id,
        name,
      })),
    ),
  );
}

/** Whether the text these parts are printed as reads as the same parts. */
function isRead(parts: readonly TemplatePart[]): boolean {
  const read = readTemplate(printTemplate(parts));
  return read.ok && isDeepStrictEqual(read.value, parts);
}

/**
 * Every way in which a document does not hold together. A reader's caller asks this before
 * it relies on the document.
 */
export function faultsIn(root: Root): readonly Fault[] {
  return [
    ...danglingEdges(root).map((edge) => ({ fault: 'dangling' as const, ...edge })),
    ...definitionFaultsIn(root),
    ...pathsOfNoText(root),
    ...serversOfNoText(root),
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
    ...boundaryFaultsIn(root.definitions, apisOf(root)),
  ];
}
