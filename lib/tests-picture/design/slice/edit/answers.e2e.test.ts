/**
 * An edit changes the answers it was asked to change, or it is refused.
 *
 * Operation g has the response that is edited and h a response beside it, which may refer to
 * what g refers to. Each edit that is made is judged by Ajv, on the JSON Schema written
 * before it and after: what was accepted still is, what was refused still is but for the
 * property, and g accepts the property on everything it accepted without it.
 */

import { readFileSync } from 'node:fs';

import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { describe, expect, it } from 'vitest';

import {
  NONE,
  STRING,
  all,
  array,
  at,
  closed,
  fields,
  named,
  object as shapeOf,
  ref,
} from '../../build.js';
import { on } from '../../build-boundary.js';
import type { Field, Shape } from '../../model.js';
import type { Root } from '../../root.js';
import { eachOf } from '../../shapes.js';
import { closeObjects } from '../close.js';
import { readDocument } from '../read/boundary.js';
import { readSchema } from '../read/schema.js';
import { readText } from '../read/source.js';
import type { Result } from '../result.js';
import { alone, writeJsonSchemas } from '../write/json-schema/document.js';

import { addProperty } from './add-property.js';
import type { Property } from './add-property.js';

const JSON_TYPE = 'application/json';

function given<T>(result: Result<T, unknown>): T {
  if (!result.ok) {
    throw new Error('refused', { cause: result.error });
  }
  return result.value;
}

const TEXT = { type: 'string' };

/** An object whose properties are text. */
function object(required: readonly string[], optional: readonly string[] = []): object {
  return {
    type: 'object',
    properties: Object.fromEntries([...required, ...optional].map((name) => [name, TEXT])),
    required,
    additionalProperties: false,
  };
}

/** An object whose `kind` is one text, as an API tells its branches apart. */
function kindOf(kind: string, ...others: readonly string[]): object {
  return {
    type: 'object',
    properties: {
      kind: { type: 'string', enum: [kind] },
      ...Object.fromEntries(others.map((name) => [name, TEXT])),
    },
    required: ['kind', ...others],
    additionalProperties: false,
  };
}

const RECORD = { type: 'object', additionalProperties: TEXT };
const to = (name: string): object => ({ $ref: `#/components/schemas/${name}` });

function document(g: object, h: object, schemas: object): Root {
  const answering = (operationId: string, schema: object): object => ({
    get: {
      operationId,
      responses: { '200': { description: 'Done', content: { [JSON_TYPE]: { schema } } } },
    },
  });
  const source = given(
    readText(
      JSON.stringify({
        openapi: '3.1.0',
        info: { title: 'Two answers', version: '1' },
        paths: { '/g': answering('g', g), '/h': answering('h', h) },
        components: { schemas },
      }),
      'json',
    ),
  );
  return given(readDocument(source, (node) => readSchema(node, source)));
}

type Choice = Extract<Shape, { readonly kind: 'one' }>;

function isChoice(value: object): value is Choice {
  return 'kind' in value && value.kind === 'one';
}

/** Every choice of exactly one, at any depth. */
function choicesIn(value: unknown): readonly Choice[] {
  if (typeof value !== 'object' || value === null) {
    return [];
  }
  const members: readonly unknown[] =
    value instanceof Map ? [...value.values()] : Object.values(value);
  return [...(isChoice(value) ? [value] : []), ...members.flatMap(choicesIn)];
}

type Answers = (value: unknown) => boolean;

const AJV = new Ajv2020({ strict: false });
addFormats.default(AJV);

interface TwoAnswers {
  readonly g: Answers;
  readonly h: Answers;
}

/** What Ajv says of each operation's answer, from the JSON Schema written of it. */
function answersOf(root: Root): TwoAnswers {
  const schemas = given(writeJsonSchemas(given(closeObjects(root)).root));
  const of = (operation: string): Answers => {
    const validate = AJV.compile(
      given(alone(schemas, 'operations', operation, 'responses', '200', JSON_TYPE)),
    );
    return (value) => validate(value);
  };
  return { g: of('g'), h: of('h') };
}

const URI: Shape = {
  kind: 'by-kind',
  kinds: { string: { format: { name: 'uri', whose: 'shared' } } },
};
const GOOD = 'https://example.org/';
const OPTIONAL: Field = { presence: 'optional', shape: STRING };

function add(
  root: Root,
  field: Field = OPTIONAL,
  referenced: Property['referenced'] = 'every use',
): ReturnType<typeof addProperty> {
  const operation = { by: 'name', name: 'g' } as const;
  return addProperty(
    root,
    { operation, on: on(200), mediaType: JSON_TYPE },
    { name: 'p', field, referenced },
  );
}

describe('a property that would change another answer', () => {
  const SCHEMAS = { A: object(['a']), B: object(['a'], ['p']) };

  it('is refused where another operation has a choice that two branches may then match', () => {
    const root = document(to('A'), { oneOf: [to('A'), to('B')] }, SCHEMAS);

    expect(answersOf(root).h({ a: '', p: '' })).toBe(true);
    expect(add(root)).toMatchObject({
      ok: false,
      error: [
        {
          kind: 'MAY-MATCH-TWICE',
          why: { branches: [0, 1] },
          at: { definition: { place: [{}, {}, { step: 'response' }, { step: 'media' }] } },
        },
      ],
    });
  });

  it('is refused where the choice is inside another schema, with the steps to it', () => {
    const inside = {
      type: 'object',
      properties: { one: { type: 'array', items: { oneOf: [to('B'), to('Again')] } } },
      additionalProperties: false,
    };
    const root = document(to('A'), to('H'), { ...SCHEMAS, Again: to('A'), H: inside });

    expect(add(root)).toMatchObject({
      ok: false,
      error: [
        {
          kind: 'MAY-MATCH-TWICE',
          at: {
            definition: { place: [{ step: 'named', name: 'H' }] },
            steps: [{ step: 'field', name: 'one' }, { step: 'after' }],
          },
        },
      ],
    });
  });

  it('is made on a copy, which leaves the other operation as it was', () => {
    const root = document(to('A'), { oneOf: [to('A'), to('B')] }, SCHEMAS);
    const after = answersOf(given(add(root, OPTIONAL, 'copy')));

    expect(after.g({ a: '', p: '' })).toBe(true);
    expect(after.h({ a: '', p: '' })).toBe(true);
  });

  it('is refused where a record beside the object accepts it already', () => {
    const root = document({ oneOf: [object([], ['a']), RECORD] }, TEXT, {});

    expect(answersOf(root).g({ p: 'y' })).toBe(true);
    expect(add(root)).toMatchObject({
      ok: false,
      error: [{ kind: 'MAY-MATCH-TWICE', why: { branches: [0, 1] } }],
    });
  });

  it('is refused where the object accepts more under that name', () => {
    const root = document(RECORD, TEXT, {});

    expect(answersOf(root).g({ p: 'y' })).toBe(true);
    expect(add(root, { presence: 'optional', shape: URI })).toMatchObject({
      ok: false,
      error: [{ kind: 'NARROWS' }],
    });
    expect(add(root).ok).toBe(true);
  });

  const A = ref(at(named('A')));
  const WITHOUT_P = shapeOf({ rest: NONE, fields: fields({ a: STRING }) });
  it.each<readonly [string, Shape, Field['presence'], object]>([
    ['a negation', { kind: 'not', of: A }, 'optional', { steps: [{ step: 'negated' }] }],
    ['a condition', { kind: 'when', test: A }, 'optional', { steps: [{ step: 'test' }] }],
    [
      'items that are counted',
      array({ contains: { shape: A, least: 1n } }),
      'optional',
      { steps: [{ step: 'contains' }] },
    ],
    ['shapes that must all hold', all(A, WITHOUT_P), 'required', {}],
    ['a rule for what is left over', closed(A), 'optional', { steps: [{ step: 'over' }] }],
  ])('is refused where another schema puts this one in %s', (_what, shape, presence, where) => {
    const root = document(to('A'), TEXT, SCHEMAS);
    const id = at(named('Other'));
    const other = { id, aliases: [], is: shape };
    const { definitions } = root;
    const edited = add(
      { ...root, definitions: { ...definitions, shape: [...definitions.shape, other] } },
      { presence, shape: STRING },
    );

    expect(edited).toMatchObject({
      ok: false,
      error: [{ kind: 'NOT-YET-BUILT', at: { definition: id, ...where } }],
    });
  });
});

describe('a property on branches that a required constant keeps apart', () => {
  const SCHEMAS = { A: kindOf('a', 'x'), B: kindOf('b', 'x') };

  it('is made in one of them, for every use', () => {
    const root = document(to('A'), { oneOf: [to('A'), to('B')] }, SCHEMAS);
    const { h } = answersOf(given(add(root)));

    expect(h({ kind: 'a', x: '', p: '' })).toBe(true);
    expect(h({ kind: 'b', x: '', p: '' })).toBe(false);
    expect(h({ kind: 'b', x: '' })).toBe(true);
  });

  it('is made in all of them', () => {
    const root = document({ type: 'object', oneOf: Object.values(SCHEMAS) }, TEXT, {});
    const { g } = answersOf(given(add(root)));

    expect(g({ kind: 'a', x: '', p: '' })).toBe(true);
    expect(g({ kind: 'b', x: '', p: '' })).toBe(true);
  });
});

describe("a property on any branch of Oak's own choices of exactly one", () => {
  const text = readFileSync(
    new URL(
      '../../../../tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json',
      import.meta.url,
    ),
    'utf8',
  );
  const source = given(readText(text, 'json'));
  const oak = given(readDocument(source, (node) => readSchema(node, source)));
  const choices = choicesIn(oak.definitions);

  /** Operation g answers with one branch, by name, and h with the choice that refers to it. */
  function branchAlone(choice: Choice, index: number, branch: Shape): Root {
    const root = document(to('A'), to('H'), { A: TEXT, H: TEXT });
    const of = eachOf(choice.of, (one, position) =>
      position === index ? ref(at(named('A'))) : one,
    );
    const [a, h] = root.definitions.shape;
    if (a === undefined || h === undefined) {
      throw new Error('the document has two schemas');
    }
    const shape = [
      { ...a, is: branch },
      { ...h, is: { ...choice, of } },
    ];
    return { ...root, definitions: { ...root.definitions, shape } };
  }

  it('is made, because a required constant keeps the branches apart', () => {
    expect(choices).toHaveLength(16);
    const edits = choices.flatMap((choice) =>
      choice.of.map((branch, index) => add(branchAlone(choice, index, branch))),
    );

    expect(edits.length).toBeGreaterThan(32);
    expect(edits.flatMap((edited) => (edited.ok ? [] : edited.error))).toEqual([]);
  });
});

/** Values without the property: each of three keys absent, of text, or of something else. */
const VALUES = [{}, { a: 'a' }, { a: 5 }].flatMap((a) =>
  [{}, { b: 'b' }, { b: 5 }].flatMap((b) =>
    [{}, { kind: 'a' }, { kind: 'b' }].map((kind) => ({ ...a, ...b, ...kind })),
  ),
);

interface Wrong {
  readonly what: string;
  readonly value: object;
}

/** What an edit changed besides what it was asked to. */
function wrongIn(before: TwoAnswers, after: TwoAnswers, presence: Field['presence']): Wrong[] {
  return [...wrongAt(before.g, after.g, presence), ...wrongAt(before.h, after.h, presence)].concat(
    VALUES.filter((value) => before.g(value) && !after.g({ ...value, p: GOOD })).map((value) => ({
      what: 'the property is refused on what was accepted without it',
      value,
    })),
  );
}

function wrongAt(before: Answers, after: Answers, presence: Field['presence']): Wrong[] {
  return VALUES.flatMap((value) => {
    const withP = [GOOD, 'y', 5].map((p) => ({ ...value, p }));
    const kept = presence === 'optional' ? [value, ...withP] : withP;
    const onRefused = before(value) ? [] : withP;
    return [
      ...kept
        .filter((one) => before(one) && !after(one))
        .map((one) => ({ what: 'refused, and was accepted', value: one })),
      ...[value, ...onRefused]
        .filter((one) => !before(one) && after(one))
        .map((one) => ({ what: 'accepted, and was refused', value: one })),
    ];
  });
}

describe('every edit that is made', () => {
  const SCHEMAS = {
    A: object(['a']),
    Loose: object([], ['a']),
    Unstated: { type: 'object', properties: { a: TEXT }, required: ['a'] },
    WithP: object(['a'], ['p']),
    NeedsP: object(['a', 'p']),
    Other: object(['b'], ['a']),
    Record: RECORD,
    KindA: kindOf('a'),
    KindB: kindOf('b'),
    Choice: { oneOf: [object(['a']), object(['b'])] },
    Any: { anyOf: [to('A'), to('Other')] },
    Null: { type: 'null' },
  };
  const names = Object.keys(SCHEMAS);
  const pairs = names.flatMap((one) =>
    names.filter((other) => other !== one).map((other) => [to(one), to(other)] as const),
  );
  const DOCUMENTS = [
    ...pairs.map(([one, other]) => [one, { oneOf: [one, other] }] as const),
    ...pairs.map(([one, other]) => [one, { anyOf: [one, other] }] as const),
    ...pairs.map(([one, other]) => [{ oneOf: [one, other] }, other] as const),
    ...pairs.map(([one, other]) => [{ anyOf: [one, other] }, { oneOf: [other, one] }] as const),
  ].flatMap(([g, h]) => {
    const root = document(g, h, SCHEMAS);
    return closeObjects(root).ok ? [{ g, h, root, before: answersOf(root) }] : [];
  });

  it.each<readonly [string, Field]>([
    ['optional text', OPTIONAL],
    ['an optional address', { presence: 'optional', shape: URI }],
    ['required text', { presence: 'required', shape: STRING }],
    ['a required address', { presence: 'required', shape: URI }],
  ])('keeps every other answer: %s', (_what, field) => {
    const wrong: unknown[] = [];
    const count = { made: 0, refused: 0 };
    for (const { g, h, root, before } of DOCUMENTS) {
      for (const referenced of ['every use', 'copy'] as const) {
        const edited = add(root, field, referenced);
        if (edited.ok && closeObjects(edited.value).ok) {
          count.made += 1;
          const found = wrongIn(before, answersOf(edited.value), field.presence);
          wrong.push(...found.map((one) => ({ ...one, referenced, g, h })));
        } else {
          count.refused += 1;
        }
      }
    }

    expect(wrong.slice(0, 5)).toEqual([]);
    expect(count.made).toBeGreaterThan(100);
    expect(count.refused).toBeGreaterThan(100);
  });
});
