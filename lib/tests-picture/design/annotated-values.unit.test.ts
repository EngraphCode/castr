/** OpenAPI 3.2.1's own example, "Model with Annotated Enumeration", and what is like it. */

import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';

import type { JsonValue } from '../refusals/judge.js';

import { annotatedValues } from './annotated-values.js';
import { EVERY, STRING, model } from './build.js';
import { canonical } from './canonical.js';
import { asStated } from './evaluate.js';
import { constantOf } from './exact.js';
import type { Bare, Shape } from './model.js';

const RGB = {
  title: 'Red, Green, Blue',
  description: 'Specify colors with the red, green, and blue additive color model',
};
const CMYK = {
  title: 'Cyan, Magenta, Yellow, Black',
  description: 'Specify colors with the cyan, magenta, yellow, and black subtractive color model',
};

function only(value: JsonValue): Bare {
  return { kind: 'values', values: [constantOf(value)] };
}

const BY_LIGHT: Shape = { kind: 'said', said: RGB, of: only('RGB') };
const BY_INK: Shape = { kind: 'said', said: CMYK, of: only('CMYK') };
const COLOURS: Shape = { kind: 'one', of: [BY_LIGHT, BY_INK] };

describe('a choice of stated values with words', () => {
  it('is read as those values, each with its own words, and keeps its one form', () => {
    // The canonical form puts the branches in its one order, for their own says nothing.
    expect(canonical(COLOURS)).toEqual({ kind: 'one', of: [BY_INK, BY_LIGHT] });
    expect(annotatedValues(COLOURS)).toEqual([
      { value: constantOf('RGB'), said: RGB },
      { value: constantOf('CMYK'), said: CMYK },
    ]);
    expect(annotatedValues({ kind: 'said', said: { title: 'A colour' }, of: COLOURS })).toEqual(
      annotatedValues(COLOURS),
    );
  });

  it('accepts the values in the list and no other, as Ajv does', () => {
    const judged = new Ajv2020().compile({
      oneOf: [
        { const: 'RGB', ...RGB },
        { const: 'CMYK', ...CMYK },
      ],
    });
    const listed = (annotatedValues(COLOURS) ?? []).map(({ value }) => value);

    for (const value of ['RGB', 'CMYK', 'rgb', 1, null]) {
      const { accepted } = asStated(model(COLOURS), { present: true, value });
      expect(accepted).toBe(judged(value));
      expect(listed).toEqual(
        accepted
          ? expect.arrayContaining([constantOf(value)])
          : expect.not.arrayContaining([constantOf(value)]),
      );
    }
  });
});

describe('what is no list of values', () => {
  it.each<readonly [string, Shape]>([
    ['one value twice', { kind: 'one', of: [only('a'), only('a')] }],
    ['a branch that is no value', { kind: 'one', of: [only('a'), STRING] }],
    [
      'a branch of several',
      { kind: 'some', of: [{ kind: 'values', values: [constantOf(1), constantOf(2)] }] },
    ],
    ['a choice decided by order', { kind: 'first', of: [only('a'), only('b')] }],
    ['no choice', EVERY],
  ])('%s', (_name, shape) => {
    expect(annotatedValues(shape)).toBeUndefined();
  });
});
