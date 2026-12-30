/**
 * The type writer, held to what the compiler makes of the types it prints.
 *
 * Each shape is written by hand, and so is the type it must equal. The compiler then says
 * which values the printed type accepts, with and without `exactOptionalPropertyTypes`,
 * and whether the two types are one. Assignability alone would pass `any`; identity does not.
 */

import { Project } from 'ts-morph';
import { SyntaxKind, factory } from 'typescript';
import type { TypeNode } from 'typescript';
import { describe, expect, it } from 'vitest';

import { ANY, EVERY, NONE, STRING, array, at, fields, named, object, ref } from '../../../build.js';
import { constantOf, exactOfText } from '../../../exact.js';
import type { AtLeastOne, ObjectPart, Shape } from '../../../model.js';
import { eachOf } from '../../../shapes.js';
import { exportedInterface, identifier, print, property, stringNode } from '../../tree.js';
import { unexpressible } from '../refusal.js';
import type { ModelPlace, WriterRefusal, Written } from '../refusal.js';

import { writeType } from './schema.js';

const HERE: ModelPlace = { definition: at(named('Written')), steps: [] };
const NOT_FOUND = at(named('error.NOT_FOUND'));

const closed = (part: Partial<ObjectPart>): Shape => object({ rest: NONE, ...part });
const oneOf = (...texts: AtLeastOne<string>): Shape => ({
  kind: 'values',
  values: eachOf(texts, constantOf),
});

const REASON = closed({ fields: fields({ reason: STRING }, ['reason']) });

/** Every form this wave writes, as the responses of one operation use them. */
const STAGES: Shape = {
  kind: 'said',
  said: {
    title: 'Stages',
    description: 'the stages of a subject',
    default: constantOf([]),
    examples: [constantOf([])],
    deprecated: true,
  },
  of: array({
    after: closed({
      fields: fields(
        {
          slug: oneOf('ks1', 'say "it\'s"\n', '__proto__'),
          'key-stage title': STRING,
          issues: array({ after: oneOf('a', 'b') }),
          failure: ref(NOT_FOUND),
        },
        ['slug', 'key-stage title'],
      ),
    }),
  }),
};

const STAGES_BY_HAND = `{
  slug: 'ks1' | 'say "it\\'s"\\n' | '__proto__';
  'key-stage title': string;
  issues?: ('a' | 'b')[];
  failure?: { reason: string };
}[]`;

/** A module holds its named schemas under their own names, which need not be identifiers. */
function refer(to: ModelPlace['definition'], from: ModelPlace): Written<TypeNode> {
  const [step] = to.place;
  return step?.step === 'named' && step.name === 'error.NOT_FOUND'
    ? {
        ok: true,
        value: factory.createIndexedAccessTypeNode(
          factory.createTypeReferenceNode(identifier('Schemas')),
          factory.createLiteralTypeNode(stringNode(step.name)),
        ),
      }
    : unexpressible(from, 'references', 'the module holds no such type');
}

function typeOf(shape: Shape): TypeNode {
  const written = writeType(shape, HERE, refer);
  if (!written.ok) {
    throw new Error('refused', { cause: written.error });
  }
  return written.value;
}

function refusalsOf(shape: Shape): readonly WriterRefusal[] {
  const written = writeType(shape, HERE, refer);
  return written.ok ? [] : written.error;
}

const IDENTITY = `
type Same<A, B> =
  (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
`;

/** How many things the compiler objects to in a program that uses the printed type. */
function objections(type: TypeNode, program: string, exactOptionalPropertyTypes: boolean): number {
  const project = new Project({
    useInMemoryFileSystem: true,
    compilerOptions: { strict: true, noEmit: true, exactOptionalPropertyTypes },
  });
  const module = project.createSourceFile(
    'written.ts',
    print([
      exportedInterface(identifier('Schemas'), [
        property('error.NOT_FOUND', typeOf(REASON), 'required'),
      ]),
      exportedInterface(identifier('Holder'), [property('written', type, 'required')]),
    ]),
  );
  const user = project.createSourceFile(
    'user.ts',
    `import type { Holder } from './written';\ntype Written = Holder['written'];${IDENTITY}${program}`,
  );
  return [module, user].flatMap((file) => file.getPreEmitDiagnostics()).length;
}

const value = (text: string): string => `export const value: Written = ${text};`;
const same = (type: string): string => `export const same: Same<Written, ${type}> = true;`;

describe.each([
  ['with exactOptionalPropertyTypes', true],
  ['without exactOptionalPropertyTypes', false],
])('the type written for a shape, %s', (_mode, exact) => {
  it.each([
    ['no items', '[]'],
    ['only the required keys', "[{ slug: 'ks1', 'key-stage title': '' }]"],
    [
      'every key',
      "[{ slug: '__proto__', 'key-stage title': '', issues: ['a'], failure: { reason: '' } }]",
    ],
  ])('accepts %s', (_what, text) => {
    expect(objections(typeOf(STAGES), value(text), exact)).toBe(0);
  });

  it.each([
    ['what is not an array', "{ slug: 'ks1', 'key-stage title': '' }"],
    ['a required key left out', "[{ slug: 'ks1' }]"],
    ['a value not listed', "[{ slug: 'ks9', 'key-stage title': '' }]"],
    ['a value of another kind', "[{ slug: 'ks1', 'key-stage title': 1 }]"],
    ['null for a string', "[{ slug: 'ks1', 'key-stage title': null }]"],
    ['an unknown key', "[{ slug: 'ks1', 'key-stage title': '', more: '' }]"],
    ['a wrong item inside', "[{ slug: 'ks1', 'key-stage title': '', issues: ['c'] }]"],
    ['a wrong value by reference', "[{ slug: 'ks1', 'key-stage title': '', failure: {} }]"],
  ])('refuses %s', (_what, text) => {
    expect(objections(typeOf(STAGES), value(text), exact)).toBe(1);
  });

  it('takes `undefined` for an optional key only where the option lets it', () => {
    const text = "[{ slug: 'ks1', 'key-stage title': '', issues: undefined }]";

    expect(objections(typeOf(STAGES), value(text), exact)).toBe(exact ? 1 : 0);
  });

  it('is the type written by hand, and no other', () => {
    const any = factory.createKeywordTypeNode(SyntaxKind.AnyKeyword);

    expect(objections(typeOf(STAGES), same(STAGES_BY_HAND), exact)).toBe(0);
    expect(objections(typeOf(STRING), same('string'), exact)).toBe(0);
    expect(objections(typeOf(STRING), same('any'), exact)).toBe(1);
    expect(objections(any, same(STAGES_BY_HAND), exact)).toBe(1);
    expect(objections(factory.createArrayTypeNode(any), same(STAGES_BY_HAND), exact)).toBe(1);
  });
});

const UNBUILT: readonly (readonly [string, Shape])[] = [
  ['every value', EVERY],
  ['no value', NONE],
  ['a whole number', { kind: 'by-kind', kinds: { number: { whole: true } } }],
  ['a length', { kind: 'by-kind', kinds: { string: { length: { least: 1n } } } }],
  ['a listed number', { kind: 'values', values: [constantOf('a'), constantOf(1)] }],
  ['any array', { kind: 'by-kind', kinds: { array: 'any' } }],
  ['unstated items', array({})],
  ['distinct items', array({ after: STRING, distinct: true })],
  ['any object', { kind: 'by-kind', kinds: { object: 'any' } }],
  ['an unstated policy for keys', object({ fields: fields({ a: STRING }) })],
  ['an open object', object({ fields: fields({ a: STRING }), rest: EVERY })],
  [
    'a key required apart from its shape',
    closed({ fields: fields({ a: STRING }), required: new Set(['a']) }),
  ],
  ['all of several', { kind: 'all', of: [STRING] }],
  ['the first of several', { kind: 'first', of: [STRING] }],
  ['a negation', { kind: 'not', of: STRING }],
  ['a condition', { kind: 'when', test: STRING }],
  [
    'a reference to nothing',
    {
      kind: 'reference',
      edge: { target: { state: 'undeclared', called: { by: 'reference', reference: 'a' } } },
    },
  ],
  [
    'a reference in scope',
    {
      kind: 'reference-in-scope',
      anchor: 'a',
      edge: { target: { state: 'undeclared', called: { by: 'reference', reference: 'a' } } },
    },
  ],
  ['what is left over', { kind: 'rest-of', over: STRING, keys: NONE }],
  [
    'a default that inserts',
    { kind: 'absent-becomes', of: STRING, value: constantOf('a'), checked: true },
  ],
  ['a direction', { kind: 'said', said: { direction: 'read-only' }, of: STRING }],
];

describe('what the type writer has not built', () => {
  it.each(UNBUILT)('is refused and never written: %s', (_what, shape) => {
    expect(refusalsOf(shape)).toMatchObject([{ kind: 'NOT-YET-BUILT', at: HERE }]);
  });

  it('says where in the model each refusal stands, and gives them all', () => {
    const shape = array({
      after: closed({ fields: fields({ a: EVERY, b: STRING, c: ref(at(named('Gone'))) }) }),
    });

    expect(refusalsOf(shape)).toMatchObject([
      {
        kind: 'NOT-YET-BUILT',
        at: { ...HERE, steps: [{ step: 'after' }, { step: 'field', name: 'a' }] },
      },
      {
        kind: 'UNEXPRESSIBLE',
        at: { ...HERE, steps: [{ step: 'after' }, { step: 'field', name: 'c' }] },
      },
    ]);
  });

  it('is not a bound that no number holds, which JavaScript has no value for', () => {
    const most = (text: string): Shape => {
      const value = exactOfText(text);
      if (!value.ok) {
        throw new Error('not a number', { cause: value.error });
      }
      return {
        kind: 'by-kind',
        kinds: { number: { most: { value: value.value, exclusive: false } } },
      };
    };

    expect(refusalsOf(most('300'))).toEqual([]);
    expect(refusalsOf(most('0.5'))).toEqual([]);
    expect(writeType(most('1e400'), HERE, refer)).toEqual(
      unexpressible(HERE, 'numbers', 'no double is this bound'),
    );
  });

  it('is refused for each kind of value it stands beside', () => {
    expect(refusalsOf({ kind: 'by-kind', kinds: ANY })).toMatchObject([
      { why: { of: 'arrays' } },
      { why: { of: 'objects' } },
    ]);
  });
});
