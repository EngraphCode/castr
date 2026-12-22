/**
 * No fact of the model can be lost without a word.
 *
 * A fact is planted in every body the model's types have, found in the files that hold them:
 * each type, each member of each union, and what is written inside another. The compiler is
 * asked who does not compile for it. Whoever reads a value of that type must: until they say what becomes
 * of the fact, there is no program. Where a cell of the table does not fail, it says why
 * nothing is lost there, and the compiler is asked that too. The prototype's source files
 * are read from the repository, so this is an end-to-end test.
 */

import { describe, expect, it } from 'vitest';

import {
  asItIs,
  defaultsThatHideAKind,
  makersWithoutFact,
  withAnotherKindOfShape,
  withFacts,
} from './planted-facts.js';
import type { Planted } from './planted-facts.js';

/** Each reader of the model but the reader of documents, and the files it is. */
const CONSUMERS = {
  Zod: ['slice/write/zod/', 'slice/write/registries.ts', 'slice/write/choice.ts'],
  types: ['slice/write/types/', 'slice/write/choice.ts'],
  'JSON Schema': ['slice/write/json-schema/', 'slice/write/registries.ts'],
  // Its schemas are those of JSON Schema, by the same files.
  OpenAPI: ['slice/write/openapi/', 'slice/write/json-schema/'],
  endpoints: ['slice/write/endpoints/'],
  closing: ['slice/close.ts', 'slice/carrier.ts'],
  editing: ['slice/edit/', 'slice/carrier.ts'],
  canonical: ['canonical.ts', 'canonical-root.ts', 'xml-node.ts'],
  // It answers for the closing and the editing, so what it loses would be lost in both.
  branches: ['slice/branches.ts'],
  evaluate: ['evaluate.ts', 'evaluate-scalars.ts', 'string-formats.ts'],
} as const;

/** What several of them ask, each of which keeps to the one way there is to read such a value. */
const DOORS = ['shapes.ts', 'exact.ts', 'filed.ts', 'slice/grammar/'];

type Consumer = keyof typeof CONSUMERS;

/** A reason a consumer loses nothing though it compiles. */
type Why =
  /** It copies the value as it is, or compares it whole, the fact with it. */
  | 'kept whole'
  /** It holds no such value, or opens none: what it makes says nothing of them. */
  | 'not of its concern'
  /** It refuses every value of the type, or whatever holds one. */
  | 'refused whole'
  /** By its own type, what is said changes no value a shape accepts. */
  | 'changes no answer'
  /** It reads such a value by a function others use too, and that does not compile. */
  | 'through one door'
  /** By its own type, it is no part of what a document means. */
  | 'beside the meaning'
  /** Only a yes is relied on, and it never says yes of such a value. */
  | 'is not sure'
  /** The same, and what such a value says can only refuse more, which makes no yes untrue. */
  | 'only refuses more';

type Row = Readonly<Record<Consumer, 'fails' | Why>>;

const EVERYWHERE = (why: Why): Row => ({
  Zod: why,
  types: why,
  'JSON Schema': why,
  OpenAPI: why,
  endpoints: why,
  closing: why,
  editing: why,
  branches: why,
  canonical: why,
  evaluate: why,
});

/** Everyone who goes through a shape. No endpoint holds one. */
const A_SHAPE: Row = {
  Zod: 'fails',
  types: 'fails',
  'JSON Schema': 'fails',
  OpenAPI: 'fails',
  endpoints: 'not of its concern',
  closing: 'fails',
  editing: 'fails',
  branches: 'fails',
  canonical: 'fails',
  evaluate: 'fails',
};

/** A bound or a count: closing and editing change objects, and copy the rest. */
const A_SCALAR: Row = {
  ...A_SHAPE,
  closing: 'kept whole',
  editing: 'kept whole',
  branches: 'only refuses more',
};

/** What a scalar or an object says that no writer writes yet. */
const REFUSED_BY_WRITERS = {
  Zod: 'refused whole',
  types: 'refused whole',
  'JSON Schema': 'refused whole',
  OpenAPI: 'refused whole',
} as const;

/** A word said of a shape. */
const A_WORD: Row = {
  ...A_SCALAR,
  branches: 'changes no answer',
  evaluate: 'changes no answer',
};

/** What is inside a word that every writer of schemas refuses. No type holds a word. */
const UNWRITTEN_WORD: Row = {
  ...A_WORD,
  ...REFUSED_BY_WRITERS,
  types: 'changes no answer',
  canonical: 'kept whole',
};

const OF_DOCUMENTS: Row = {
  ...EVERYWHERE('not of its concern'),
  canonical: 'kept whole',
  ...REFUSED_BY_WRITERS,
  endpoints: 'refused whole',
  closing: 'kept whole',
  editing: 'kept whole',
};

/** A part that some writers open. A model of shapes alone, which three consumers take, has none. */
const A_PART: Row = {
  Zod: 'fails',
  types: 'fails',
  'JSON Schema': 'fails',
  OpenAPI: 'fails',
  endpoints: 'fails',
  closing: 'kept whole',
  editing: 'kept whole',
  branches: 'not of its concern',
  canonical: 'fails',
  evaluate: 'not of its concern',
};

/** A part that carries a shape, which the closing and the editing go into. */
const A_HOLDER: Row = { ...A_PART, closing: 'fails', editing: 'fails' };

const NO_SCHEMA = {
  Zod: 'not of its concern',
  types: 'not of its concern',
  'JSON Schema': 'not of its concern',
} as const;

/** What is said of calls and not of values: in no schema and no type. */
const OF_CALLS: Row = { ...A_PART, ...NO_SCHEMA };

/** A part nothing writes yet: the writer of OpenAPI refuses each definition it did not write. */
const UNWRITTEN: Row = {
  ...OF_CALLS,
  OpenAPI: 'refused whole',
  endpoints: 'not of its concern',
};

/** A flow of OAuth 2, of which no writer writes any. */
const A_FLOW: Row = { ...UNWRITTEN, endpoints: 'refused whole', canonical: 'kept whole' };

/** What is read by a grammar, wherever a part holds it. */
const A_TEXT: Row = {
  ...A_PART,
  canonical: 'kept whole',
  Zod: 'through one door',
  types: 'through one door',
  'JSON Schema': 'through one door',
  OpenAPI: 'through one door',
  endpoints: 'through one door',
};

/**
 * What each consumer does with a fact in each body of the types. A body with no row has that
 * of the nearest type or body it is in, so a member added to a union is here already.
 */
const TABLE: Readonly<Record<string, Row>> = {
  Shape: A_SHAPE,
  'Shape[every]': { ...A_SHAPE, branches: 'is not sure', canonical: 'kept whole' },
  'Shape[none]': { ...A_SHAPE, canonical: 'kept whole' },
  'Shape[first]': { ...A_SHAPE, branches: 'is not sure' },
  'Shape[not]': { ...A_SHAPE, branches: 'is not sure' },
  'Shape[when]': { ...A_SHAPE, branches: 'is not sure' },
  'Shape[reference]': { ...A_SHAPE, canonical: 'kept whole' },
  'Shape[reference-in-scope]': { ...A_SHAPE, branches: 'is not sure', canonical: 'kept whole' },
  'Shape[rest-of]': { ...A_SHAPE, branches: 'is not sure' },
  'Shape[absent-becomes]': { ...A_SHAPE, branches: 'is not sure' },
  ByKind: A_SHAPE,
  ObjectPart: A_SHAPE,
  KeysByPattern: { ...A_SHAPE, ...REFUSED_BY_WRITERS, branches: 'is not sure' },
  KeysByShape: { ...A_SHAPE, ...REFUSED_BY_WRITERS, branches: 'is not sure' },
  'ObjectPart.count': { ...A_SCALAR, ...REFUSED_BY_WRITERS },
  Field: A_SHAPE,
  ArrayPart: { ...A_SHAPE, branches: 'is not sure' },
  'ArrayPart.contains': { ...A_SHAPE, ...REFUSED_BY_WRITERS, branches: 'is not sure' },
  'ArrayPart.length': A_SCALAR,
  StringPart: A_SCALAR,
  'StringPart.length': { ...A_SCALAR, ...REFUSED_BY_WRITERS },
  Pattern: { ...A_SCALAR, ...REFUSED_BY_WRITERS, canonical: 'kept whole' },
  NumberPart: A_SCALAR,
  Bound: A_SCALAR,
  // Only a plain name is written, and a format that says more is refused by its name.
  StringFormat: {
    ...A_SCALAR,
    ...REFUSED_BY_WRITERS,
    types: 'not of its concern',
    canonical: 'kept whole',
  },
  'StringFormat[PlainFormat]': {
    ...A_SCALAR,
    types: 'not of its concern',
    canonical: 'kept whole',
  },
  NumberFormat: { ...A_SCALAR, ...REFUSED_BY_WRITERS },
  ByKey: A_SHAPE,
  KeyedBranch: { ...A_SHAPE, ...REFUSED_BY_WRITERS },
  Deciding: {
    ...A_SCALAR,
    ...REFUSED_BY_WRITERS,
    canonical: 'kept whole',
  },
  Template: A_SHAPE,
  // No piece of a text is an object, and none makes a text one.
  Piece: {
    ...A_SHAPE,
    ...REFUSED_BY_WRITERS,
    closing: 'kept whole',
    branches: 'only refuses more',
  },
  'Piece[text]': {
    ...A_SCALAR,
    ...REFUSED_BY_WRITERS,
  },
  Tested: A_SHAPE,
  Exact: {
    ...EVERYWHERE('through one door'),
    types: 'not of its concern',
    endpoints: 'not of its concern',
    closing: 'kept whole',
    editing: 'kept whole',
    branches: 'kept whole',
  },
  Constant: {
    ...A_SCALAR,
    types: 'refused whole',
    branches: 'kept whole',
    canonical: 'through one door',
    evaluate: 'through one door',
  },
  'Constant[string]': {
    ...A_SCALAR,
    branches: 'kept whole',
    canonical: 'through one door',
    evaluate: 'through one door',
  },
  Said: A_WORD,
  Noted: A_WORD,
  WithContent: A_WORD,
  InXml: A_WORD,
  StringContent: UNWRITTEN_WORD,
  ContentMedia: UNWRITTEN_WORD,
  ContentEncoding: UNWRITTEN_WORD,
  AsXml: { ...UNWRITTEN_WORD, canonical: 'fails' },
  XmlNode: UNWRITTEN_WORD,
  XmlName: UNWRITTEN_WORD,
  Discriminator: UNWRITTEN_WORD,
  Edge: { ...A_SHAPE, endpoints: 'fails', canonical: 'kept whole' },
  // What leads from a part to another is kept whole by what copies it, and no shape holds one.
  EdgeTo: { ...A_PART, editing: 'through one door', canonical: 'kept whole' },
  'Edge.target[resolved]': { ...EVERYWHERE('through one door'), canonical: 'kept whole' },
  'Edge.target': {
    ...EVERYWHERE('refused whole'),
    closing: 'kept whole',
    branches: 'is not sure',
    canonical: 'kept whole',
  },
  'Edge.target[undeclared]': {
    ...EVERYWHERE('refused whole'),
    OpenAPI: 'fails',
    endpoints: 'fails',
    closing: 'kept whole',
    branches: 'is not sure',
    canonical: 'kept whole',
  },
  DefinitionId: EVERYWHERE('kept whole'),
  ResourceId: EVERYWHERE('kept whole'),
  // Each registry is by the names of one kind, and the writer of OpenAPI refuses every alias.
  Alias: {
    ...EVERYWHERE('not of its concern'),
    Zod: 'refused whole',
    types: 'refused whole',
    'JSON Schema': 'refused whole',
    OpenAPI: 'refused whole',
    closing: 'kept whole',
    editing: 'kept whole',
  },
  'Alias[component]': {
    ...EVERYWHERE('not of its concern'),
    Zod: 'fails',
    types: 'refused whole',
    'JSON Schema': 'fails',
    OpenAPI: 'refused whole',
    closing: 'kept whole',
    editing: 'kept whole',
  },
  // What an edge leads to that no document holds. The writers of OpenAPI and of endpoints name a tag so.
  Called: {
    ...EVERYWHERE('refused whole'),
    OpenAPI: 'fails',
    endpoints: 'fails',
    closing: 'kept whole',
    branches: 'is not sure',
    canonical: 'kept whole',
  },
  // A step is part of an identity, which these compare whole or add to. Some take its name.
  Step: EVERYWHERE('kept whole'),
  'Step[named]': {
    ...EVERYWHERE('kept whole'),
    Zod: 'fails',
    types: 'fails',
    'JSON Schema': 'fails',
    OpenAPI: 'fails',
  },
  'Step[part]': { ...EVERYWHERE('kept whole'), OpenAPI: 'fails', endpoints: 'fails' },
  // The root holds these in forms of its own, which the writers read.
  Model: { ...EVERYWHERE('not of its concern'), evaluate: 'fails' },
  Definition: { ...EVERYWHERE('not of its concern'), evaluate: 'fails' },
  Resource: { ...EVERYWHERE('not of its concern'), evaluate: 'fails' },
  Boundaries: EVERYWHERE('not of its concern'),
  PartDefinition: EVERYWHERE('not of its concern'),
  Part: EVERYWHERE('not of its concern'),
  UsedPart: EVERYWHERE('not of its concern'),
  // The one writer that gives a whole document back answers for all that is filed.
  Defined: { ...EVERYWHERE('kept whole'), OpenAPI: 'fails', canonical: 'fails' },
  // Every writer refuses a use that is filed as a part is.
  Reused: {
    ...EVERYWHERE('not of its concern'),
    ...REFUSED_BY_WRITERS,
    endpoints: 'refused whole',
    canonical: 'kept whole',
    closing: 'kept whole',
    editing: 'kept whole',
  },
  'Model.record': EVERYWHERE('beside the meaning'),
  'Boundaries.record': EVERYWHERE('beside the meaning'),
  Spelling: EVERYWHERE('beside the meaning'),
  Unsettled: EVERYWHERE('beside the meaning'),
  Version: { ...EVERYWHERE('beside the meaning'), OpenAPI: 'through one door' },
  // Every writer refuses a root that says which documents it is of.
  Documents: OF_DOCUMENTS,
  'Documents[of several]': { ...OF_DOCUMENTS, canonical: 'fails' },
  SourceDocument: OF_DOCUMENTS,
  OtherDocument: OF_DOCUMENTS,
  Unsaid: EVERYWHERE('beside the meaning'),
  Ignored: EVERYWHERE('beside the meaning'),
  Sourced: EVERYWHERE('beside the meaning'),
  'Sourced[part]': EVERYWHERE('beside the meaning'),
  'Sourced[shape]': EVERYWHERE('beside the meaning'),
  Supplied: EVERYWHERE('beside the meaning'),
  Place: EVERYWHERE('beside the meaning'),
  Use: { ...A_PART, editing: 'through one door', canonical: 'kept whole' },
  Words: A_PART,
  Link: { ...UNWRITTEN, OpenAPI: 'fails' },
  Carrier: A_HOLDER,
  Parameter: A_HOLDER,
  Header: A_HOLDER,
  Carried: A_HOLDER,
  'Carried[media]': {
    ...A_PART,
    canonical: 'kept whole',
    types: 'refused whole',
    OpenAPI: 'refused whole',
    endpoints: 'refused whole',
  },
  Styled: { ...OF_CALLS, canonical: 'kept whole' },
  Media: A_HOLDER,
  ContentEntry: { ...A_PART, canonical: 'kept whole' },
  MediaRange: A_TEXT,
  Encoding: UNWRITTEN,
  Encodings: UNWRITTEN,
  Api: { ...OF_CALLS, types: 'fails' },
  // A schema is found by its operation's path and method.
  ApiPath: { ...A_PART, canonical: 'kept whole' },
  'Api.contact': { ...UNWRITTEN, canonical: 'kept whole' },
  'Api.licence': { ...UNWRITTEN, canonical: 'kept whole' },
  PathItem: A_PART,
  'PathItem.operations': { ...A_PART, canonical: 'kept whole' },
  Method: A_TEXT,
  TemplatePart: A_TEXT,
  Operation: A_PART,
  'Operation.responses': { ...A_PART, canonical: 'kept whole' },
  Body: A_PART,
  Response: A_PART,
  Status: A_TEXT,
  'Status[code]': { ...A_TEXT, types: 'fails' },
  Server: OF_CALLS,
  Requirement: OF_CALLS,
  Scheme: OF_CALLS,
  'Scheme.by': { ...UNWRITTEN, endpoints: 'fails', canonical: 'kept whole' },
  'Scheme.by[http]': { ...OF_CALLS, canonical: 'kept whole' },
  'Scheme.by[oauth2]': { ...UNWRITTEN, endpoints: 'refused whole' },
  'Scheme.by[oauth2].implicit': A_FLOW,
  'Scheme.by[oauth2].password': A_FLOW,
  'Scheme.by[oauth2].clientCredentials': A_FLOW,
  'Scheme.by[oauth2].authorisationCode': A_FLOW,
  'Scheme.by[oauth2].deviceAuthorisation': A_FLOW,
  Flow: A_FLOW,
  Example: UNWRITTEN,
  'Example.value': { ...UNWRITTEN, canonical: 'kept whole' },
  Follow: UNWRITTEN,
  Passed: { ...UNWRITTEN, canonical: 'kept whole' },
  Runtime: { ...UNWRITTEN, canonical: 'kept whole' },
  Callback: UNWRITTEN,
  'Callback.calls': { ...UNWRITTEN, canonical: 'kept whole' },
  Tag: OF_CALLS,
};

const ROWS: ReadonlyMap<string, Row> = new Map(Object.entries(TABLE));

function isIn(files: readonly string[]): (file: string) => boolean {
  return (file) => files.some((one) => file.startsWith(one));
}

/** The bodies a fact was planted in, which are all that the types have, and who objected. */
const PLANTED = withFacts();

function rowOf({ name, owners }: Planted): Row | undefined {
  return [...owners, name].reduce<Row | undefined>((row, one) => ROWS.get(one) ?? row, undefined);
}

const CELLS = PLANTED.flatMap((one) => {
  const said = new Map<string, string>(Object.entries(rowOf(one) ?? {}));
  return Object.entries(CONSUMERS).map(([consumer, files]) => ({
    planted: one.name,
    consumer,
    said: said.get(consumer) ?? 'nothing',
    objectors: one.files.filter(isIn(files)),
    doors: one.files.filter(isIn(DOORS)),
  }));
});

describe('a fact added to the model', () => {
  it('is the only thing the compiler objects to', () => {
    expect(asItIs().files).toEqual([]);
  });

  it('is planted in every member of every union, and in what is inside another type', () => {
    const names = PLANTED.map(({ name }) => name);

    expect(names).toEqual(
      expect.arrayContaining([
        'Shape[values]',
        'Shape[reference-in-scope]',
        'ObjectPart.count',
        'KeysByShape',
        'Encodings[position]',
        'Scheme.by[oauth2].implicit',
      ]),
    );
    expect(new Set(names).size).toBe(names.length);
  });

  it('has a row for every body, and no row is of a body there is not', () => {
    const named = new Set(PLANTED.flatMap(({ name, owners }) => [...owners, name]));

    expect(PLANTED.filter((one) => rowOf(one) === undefined)).toEqual([]);
    expect([...ROWS.keys()].filter((name) => !named.has(name))).toEqual([]);
  });

  it.each(CELLS.filter(({ said }) => said === 'fails'))(
    'in $planted stops $consumer',
    ({ objectors }) => {
      expect(objectors).not.toEqual([]);
    },
  );

  it.each(CELLS.filter(({ said }) => said !== 'fails'))(
    'in $planted does not stop $consumer: $said',
    ({ objectors, said, doors }) => {
      expect(objectors).toEqual([]);
      expect(said !== 'through one door' || doors.length > 0).toBe(true);
    },
  );

  // `faultsIn` goes through every member of every value, whatever it is called.
  it('is gone through by the search for faults, which names none but what it compares', () => {
    expect(PLANTED.filter(({ files }) => files.includes('root.ts'))).toEqual([]);
  });
});

/**
 * The reader makes values. A fact it must state stops it; one it may leave out is a field
 * of the source that it does not take, and it refuses each of those where it stands.
 */
describe('a fact every value must state', () => {
  const READ = [
    ...[
      'Field',
      'Bound',
      'ObjectPart',
      'ArrayPart',
      'Shape[some]',
      'Use',
      'Styled',
      'StringFormat',
    ],
    ...['Edge', 'Step', 'Carried', 'Said', 'ByKind', 'PathItem', 'Operation', 'Parameter'],
    ...['Header', 'Body', 'Media', 'Response', 'Scheme', 'Tag'],
  ];

  it.each(READ)('in %s stops the reader', (type) => {
    expect(makersWithoutFact(type)).not.toEqual([]);
  });
});

describe('a kind of shape added to the model', () => {
  const { files } = withAnotherKindOfShape();

  it.each(Object.entries(CONSUMERS).filter(([consumer]) => consumer !== 'endpoints'))(
    'stops %s',
    (_consumer, its) => {
      expect(files.filter(isIn(its))).not.toEqual([]);
    },
  );

  it('is hidden by no `default`', () => {
    expect(defaultsThatHideAKind()).toEqual([]);
  });
});
