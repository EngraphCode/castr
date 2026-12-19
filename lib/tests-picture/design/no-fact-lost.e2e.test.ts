/**
 * No fact of the model can be lost without a word.
 *
 * A fact is planted in each type the model is made of, and the compiler is asked who does
 * not compile for it. Whoever reads a value of that type must: until they say what becomes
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
import type { PlantedIn } from './planted-facts.js';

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
  canonical: ['canonical.ts'],
  evaluate: ['evaluate.ts', 'string-formats.ts'],
} as const;

/** It answers for two of them, so what it loses would be lost in both. */
const BRANCHES = 'slice/branches.ts';

type Consumer = keyof typeof CONSUMERS;

/** A reason a consumer loses nothing though it compiles. */
type Why =
  /** It copies the value as it is, the fact with it. */
  | 'kept whole'
  /** It holds no such value, or opens none: what it makes says nothing of them. */
  | 'not of its concern'
  /** It refuses every value of the type, or whatever holds one. */
  | 'refused whole'
  /** By its own type, what is said changes no value a shape accepts. */
  | 'changes no answer';

type Row = Readonly<Record<Consumer, 'fails' | Why>>;

/** Everyone who goes through a shape. No endpoint holds one. */
const A_SHAPE: Row = {
  Zod: 'fails',
  types: 'fails',
  'JSON Schema': 'fails',
  OpenAPI: 'fails',
  endpoints: 'not of its concern',
  closing: 'fails',
  editing: 'fails',
  canonical: 'fails',
  evaluate: 'fails',
};

/** A kind of shape that no writer writes yet. */
const REFUSED_BY_WRITERS: Row = {
  ...A_SHAPE,
  Zod: 'refused whole',
  types: 'refused whole',
  'JSON Schema': 'refused whole',
  OpenAPI: 'refused whole',
};

/** A bound or a format: closing and editing change objects, and copy the rest. */
const A_SCALAR: Row = {
  ...A_SHAPE,
  closing: 'kept whole',
  editing: 'kept whole',
  canonical: 'kept whole',
};

/** A part that some writers open. A model of shapes alone, which two consumers take, has none. */
const A_PART: Row = {
  Zod: 'fails',
  types: 'fails',
  'JSON Schema': 'fails',
  OpenAPI: 'fails',
  endpoints: 'fails',
  closing: 'kept whole',
  editing: 'kept whole',
  canonical: 'not of its concern',
  evaluate: 'not of its concern',
};

/** A part nothing writes yet: the writer of OpenAPI refuses each definition it did not write. */
const UNWRITTEN: Row = {
  ...A_PART,
  Zod: 'not of its concern',
  types: 'not of its concern',
  'JSON Schema': 'not of its concern',
  OpenAPI: 'refused whole',
  endpoints: 'not of its concern',
};

const TABLE: Readonly<Record<PlantedIn, Row>> = {
  Field: A_SHAPE,
  Bound: { ...A_SCALAR, canonical: 'fails' },
  ObjectPart: A_SHAPE,
  ArrayPart: A_SHAPE,
  some: A_SHAPE,
  ByKind: A_SHAPE,
  StringFormat: { ...A_SCALAR, types: 'not of its concern' },
  // Nothing reads or writes one yet: each writer refuses a number's format, whatever it holds.
  NumberFormat: {
    ...A_SCALAR,
    Zod: 'refused whole',
    types: 'refused whole',
    'JSON Schema': 'refused whole',
    OpenAPI: 'refused whole',
    canonical: 'fails',
  },
  ByKey: REFUSED_BY_WRITERS,
  KeyedBranch: REFUSED_BY_WRITERS,
  Discriminator: {
    ...REFUSED_BY_WRITERS,
    types: 'changes no answer',
    closing: 'kept whole',
    editing: 'kept whole',
    canonical: 'kept whole',
    evaluate: 'changes no answer',
  },
  Said: { ...A_SCALAR, evaluate: 'changes no answer' },
  Edge: { ...A_SHAPE, endpoints: 'fails', canonical: 'kept whole' },
  // A step is part of an identity, which these compare whole or add to.
  Step: {
    ...A_SHAPE,
    endpoints: 'fails',
    closing: 'kept whole',
    editing: 'kept whole',
    canonical: 'kept whole',
    evaluate: 'kept whole',
  },
  Use: { ...A_PART, editing: 'fails' },
  Carried: { ...A_PART, closing: 'fails', editing: 'fails' },
  // How a value is written as text is in no schema and no type.
  Styled: {
    ...A_PART,
    Zod: 'not of its concern',
    types: 'not of its concern',
    'JSON Schema': 'not of its concern',
  },
  PathItem: A_PART,
  Operation: A_PART,
  Parameter: { ...A_PART, closing: 'fails', editing: 'fails' },
  Header: { ...A_PART, closing: 'fails', editing: 'fails' },
  Body: A_PART,
  Media: { ...A_PART, closing: 'fails', editing: 'fails' },
  Response: A_PART,
  Example: UNWRITTEN,
  Follow: UNWRITTEN,
  Callback: UNWRITTEN,
  Scheme: { ...UNWRITTEN, OpenAPI: 'fails', endpoints: 'fails' },
  Tag: { ...UNWRITTEN, OpenAPI: 'fails' },
};

const CELLS = Object.entries(CONSUMERS).flatMap(([consumer, files]) =>
  Object.entries(TABLE).map(([planted, row]) => ({
    consumer,
    files,
    planted,
    said: new Map<string, string>(Object.entries(row)).get(consumer),
  })),
);

function isIn(files: readonly string[]): (file: string) => boolean {
  return (file) => files.some((one) => file.startsWith(one));
}

function isPlanted(name: string): name is PlantedIn {
  return name in TABLE;
}

const FACTS = withFacts();

function objectorsTo(planted: string): readonly string[] {
  return isPlanted(planted) ? FACTS.to(planted) : [];
}

describe('a fact added to the model', () => {
  it('is the only thing the compiler objects to', () => {
    expect(asItIs().files).toEqual([]);
  });

  it.each(CELLS.filter(({ said }) => said === 'fails'))(
    'in $planted stops $consumer',
    ({ planted, files }) => {
      expect(objectorsTo(planted).filter(isIn(files))).not.toEqual([]);
    },
  );

  it.each(CELLS.filter(({ said }) => said !== 'fails'))(
    'in $planted does not stop $consumer: $said',
    ({ planted, files }) => {
      expect(objectorsTo(planted).filter(isIn(files))).toEqual([]);
    },
  );

  it.each(['Field', 'ObjectPart', 'ByKind', 'some', 'Edge'])(
    'in %s stops what the closing and the editing ask of branches',
    (planted) => {
      expect(objectorsTo(planted)).toContain(BRANCHES);
    },
  );

  // `faultsIn` goes through every member of every value, whatever it is called.
  it('is gone through by the search for faults, which names none', () => {
    expect(
      Object.keys(TABLE)
        .flatMap(objectorsTo)
        .filter(isIn(['root.ts'])),
    ).toEqual([]);
  });
});

/**
 * The reader makes values. A fact it must state stops it; one it may leave out is a field
 * of the source that it does not take, and it refuses each of those where it stands.
 */
describe('a fact every value must state', () => {
  const UNREAD = [
    'Example',
    'Follow',
    'Callback',
    'NumberFormat',
    'ByKey',
    'KeyedBranch',
    'Discriminator',
  ];

  it.each(Object.keys(TABLE).filter((one) => isPlanted(one) && !UNREAD.includes(one)))(
    'in %s stops the reader',
    (planted) => {
      expect(isPlanted(planted) ? makersWithoutFact(planted) : []).not.toEqual([]);
    },
  );
});

describe('a kind of shape added to the model', () => {
  const { files } = withAnotherKindOfShape();

  it.each(Object.entries(CONSUMERS).filter(([consumer]) => consumer !== 'endpoints'))(
    'stops %s',
    (_consumer, its) => {
      expect(files.filter(isIn(its))).not.toEqual([]);
    },
  );

  it('stops what the closing and the editing ask of branches', () => {
    expect(files).toContain(BRANCHES);
  });

  it('is hidden by no `default`', () => {
    expect(defaultsThatHideAKind()).toEqual([]);
  });
});
