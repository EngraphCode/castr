/**
 * The canonical rules: a meaning written two ways is one value, and a value that only
 * looks like another is left apart.
 */

import { isDeepStrictEqual } from 'node:util';

import { describe, it, expect } from 'vitest';

import {
  ANY,
  EVERY,
  NONE,
  NUMBER,
  ROOT,
  STRING,
  all,
  array,
  closed,
  fields,
  object,
  ofObjects,
  ref,
} from './build.js';
import { canonical } from './canonical.js';
import { VALUES } from './cases-as-values.js';
import type { Constant, Shape } from './model.js';

const TEN = { kind: 'number', value: { coefficient: 1n, exponent: 1n } } as const;
const TEN_OTHERWISE = { kind: 'number', value: { coefficient: 10n, exponent: 0n } } as const;
const NULL: Shape = { kind: 'by-kind', kinds: { null: 'any' } };

describe('one meaning written two ways', () => {
  it('a closure round the one shape it closes is that shape, closed', () => {
    const written = closed(all(object({ fields: fields({ a: STRING }) })));

    expect(canonical(written)).toEqual(object({ fields: fields({ a: STRING }), rest: NONE }));
  });

  it('a closure round a shape that states its rest is that shape', () => {
    const open = ofObjects({ fields: fields({ a: EVERY }), rest: EVERY });

    expect(canonical(closed(all(open)))).toEqual(open);
  });

  it('a closure alone closes every object', () => {
    expect(canonical(closed(EVERY))).toEqual(ofObjects({ rest: NONE }));
  });

  it('a choice between kinds is one shape by kind', () => {
    expect(canonical({ kind: 'some', of: [STRING, NULL] })).toEqual({
      kind: 'by-kind',
      kinds: { string: 'any', null: 'any' },
    });
  });

  it('nothing said of any kind is every value, and its negation is none', () => {
    expect(canonical({ kind: 'by-kind', kinds: ANY })).toEqual(EVERY);
    expect(canonical({ kind: 'not', of: { kind: 'by-kind', kinds: ANY } })).toEqual(NONE);
  });

  it('nested compositions are one composition, its branches in the one order', () => {
    expect(canonical(all(all(STRING, NUMBER), NULL))).toEqual(all(NULL, NUMBER, STRING));
  });

  it('a key that must be present and has a field is a field that must be present', () => {
    const written = object({
      fields: fields({ a: STRING, b: STRING }),
      required: new Set(['a', 'c']),
    });

    expect(canonical(written)).toEqual(
      object({ fields: fields({ a: STRING, b: STRING }, ['a']), required: new Set(['c']) }),
    );
  });

  it('a list of keys that must be present and have fields, or of none, is no list', () => {
    const having = (...keys: readonly string[]): Shape =>
      object({ fields: fields({ a: STRING }, ['a']), required: new Set(keys) });

    expect(canonical(having('a'))).toEqual(object({ fields: fields({ a: STRING }, ['a']) }));
    expect(canonical(having())).toEqual(object({ fields: fields({ a: STRING }, ['a']) }));
  });

  it('what is said round the one shape of a composition is said once, where it is said once', () => {
    const inner: Shape = { kind: 'said', said: { description: 'inner' }, of: STRING };

    expect(canonical({ kind: 'said', said: { title: 'outer' }, of: all(inner) })).toEqual({
      kind: 'said',
      said: { title: 'outer', description: 'inner' },
      of: STRING,
    });
  });

  it('two titles of one place are both kept, and what is said once is said of the whole', () => {
    const inner: Shape = {
      kind: 'said',
      said: { title: 'inner', description: 'kept' },
      of: STRING,
    };

    expect(canonical({ kind: 'said', said: { title: 'outer' }, of: all(inner) })).toEqual({
      kind: 'said',
      said: { title: 'outer', description: 'kept' },
      of: all({ kind: 'said', said: { title: 'inner' }, of: STRING }),
    });
  });

  it('what is said under a default is said of the default', () => {
    const titled: Shape = { kind: 'said', said: { title: 'a' }, of: STRING };
    const value = { kind: 'null' } as const;

    expect(canonical({ kind: 'absent-becomes', of: all(titled), value, checked: true })).toEqual({
      kind: 'said',
      said: { title: 'a' },
      of: { kind: 'absent-becomes', of: STRING, value, checked: true },
    });
  });

  it('a value listed twice is listed once', () => {
    const text = (value: string): Constant => ({ kind: 'string', value });
    const twice: Shape = { kind: 'values', values: [text('a'), text('b'), text('a')] };

    expect(canonical(twice)).toEqual({ kind: 'values', values: [text('a'), text('b')] });
    expect(
      canonical({
        kind: 'values',
        values: [TEN, TEN_OTHERWISE, { kind: 'null' }, { kind: 'null' }],
      }),
    ).toEqual({ kind: 'values', values: [TEN, { kind: 'null' }] });
  });

  it('a number is of one form, wherever it stands', () => {
    const list = (one: Constant): Constant => ({
      kind: 'array',
      items: [{ kind: 'object', members: new Map([['a', one]]) }],
    });
    const having = (ten: Constant & { kind: 'number' }): Shape => ({
      kind: 'said',
      said: { default: list(ten), examples: [list(ten)] },
      of: {
        kind: 'absent-becomes',
        checked: true,
        value: list(ten),
        of: {
          kind: 'by-kind',
          kinds: {
            number: {
              least: { value: ten.value, exclusive: false },
              most: { value: ten.value, exclusive: true },
              multipleOf: ten.value,
            },
          },
        },
      },
    });

    expect(canonical(having(TEN_OTHERWISE))).toEqual(having(TEN));
  });

  it('a list or a count that says nothing is none', () => {
    expect(canonical(object({ fields: new Map(), patterns: [], count: {} }))).toEqual(object({}));
    expect(canonical(object({ count: { least: 0n, most: 3n } }))).toEqual(
      object({ count: { most: 3n } }),
    );
    expect(canonical(array({ after: STRING, positions: [], length: { least: 0n } }))).toEqual(
      array({ after: STRING }),
    );
    expect(canonical({ kind: 'by-kind', kinds: { string: { length: {}, patterns: [] } } })).toEqual(
      STRING,
    );
  });

  it('nothing said of a shape is the shape', () => {
    expect(canonical({ kind: 'said', said: {}, of: STRING })).toEqual(STRING);
  });
});

describe('what the rules leave apart', () => {
  it('a default, or what may be one, and a composition of it, which has no answer for absence', () => {
    const value = { kind: 'string', value: 'x' } as const;
    const written: readonly Shape[] = [
      all({ kind: 'absent-becomes', of: STRING, value, checked: true }),
      { kind: 'some', of: [{ kind: 'absent-becomes', of: STRING, value, checked: true }] },
      all(ref(ROOT)),
      all(ref(ROOT), EVERY),
    ];

    expect(written.map(canonical)).toEqual(written);
  });

  it('a closure over items, where the array has `contains`', () => {
    const written: Shape = {
      kind: 'rest-of',
      over: array({ contains: { shape: STRING, least: 1n } }),
      items: NUMBER,
    };

    expect(canonical(written)).toEqual(written);
  });

  it('no item that must match, which still accounts for those that do', () => {
    const written = array({ contains: { shape: STRING, least: 0n } });

    expect(canonical(written)).toEqual(written);
  });

  it('a choice between shapes that share a kind', () => {
    const written: Shape = { kind: 'some', of: [STRING, STRING] };

    expect(canonical(written)).toEqual(written);
  });

  it('an object that states no policy and the same object closed', () => {
    const unstated = object({ fields: fields({ a: STRING }) });

    expect(isDeepStrictEqual(canonical(unstated), canonical(closed(unstated)))).toBe(false);
  });
});

describe('the cases as values', () => {
  it('are each already canonical', () => {
    const changed = Object.entries(VALUES).flatMap(([id, documents]) =>
      Object.entries(documents).flatMap(([index, value]) =>
        value.definitions.every((definition) =>
          isDeepStrictEqual(canonical(definition.shape), definition.shape),
        )
          ? []
          : [`${id} document ${index}`],
      ),
    );

    expect(changed).toEqual([]);
  });
});
