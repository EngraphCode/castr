/**
 * A prototype of the model's structure: the root that joins its two halves.
 *
 * `model.ts` holds shapes and `boundary.ts` holds an API's parts. Here one value holds a whole
 * document: every kind of thing has a list of its own, and an edge whose target is not in the
 * list of its kind is found. Nothing in `src` reads this.
 */

import { isDeepStrictEqual } from 'node:util';

import type { Api, Boundaries } from './boundary.js';
import type {
  ByKey,
  ByKind,
  Deciding,
  DefinitionId,
  Edge,
  EdgeTo,
  MediaRange,
  Model,
  Resource,
  Shape,
  TemplatePart,
} from './model.js';
import { ANY } from './build.js';
import { apiFaultsIn } from './api-faults.js';
import { boundaryFaultsIn, serversOf } from './boundary-faults.js';
import { KINDS, comesBack, definitionFaultsIn, distinct } from './definition-faults.js';
import type { DefinitionFault } from './definition-fault.js';
import { definitionAt, partsOf } from './filed.js';
import { isNamedEncoding } from './slice/grammar/content-encoding.js';
import { isDefinedByJsonSchema } from './slice/grammar/format-name.js';
import { isKeywordOfJsonSchema } from './slice/grammar/keyword-name.js';
import { isNamedMethod } from './slice/grammar/method.js';
import { printMediaType, readMediaType } from './slice/grammar/media-type.js';
import { printTemplate, readTemplate } from './slice/grammar/path-template.js';
import type { Documents } from './types/documents.js';
import type { PartFault } from './part-fault.js';
import type { Defined, Definitions } from './types/filed.js';
import type { Kind } from './types/kind.js';
import type { ValueFault } from './value-fault.js';
import { valueFaultsIn } from './value-faults.js';

export { definitionAt, isPart, partsOf, reachedBy } from './filed.js';
export type { Defined, Definitions, Filed, Reused } from './types/filed.js';
export type { Kind } from './types/kind.js';

/** Where a document is entered: the shape a value is read against, or an API. */
type Entry =
  | { readonly entry: 'shape'; readonly at: DefinitionId }
  | { readonly entry: 'api'; readonly api: Api };

/** A whole document. */
export interface Root {
  readonly entry: Entry;
  readonly definitions: Definitions;
  readonly resources: readonly Resource[];
  /** The documents it was made of. Absent where it is one, got at no known address. */
  readonly documents?: Documents;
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
  | ValueFault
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
function apisOf({ entry, documents }: Root): readonly Api[] {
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
    ...valueFaultsIn(root),
    ...apiFaultsIn(root.definitions, apisOf(root)),
  ];
}
