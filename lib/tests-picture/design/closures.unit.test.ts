/**
 * Where the profile supplies a closure, and what JSON Schema can write for it.
 */

import { describe, it, expect } from 'vitest';

import {
  EVERY,
  ROOT,
  STRING,
  all,
  at,
  closed,
  fields,
  model,
  named,
  object,
  ofObjects,
  ref,
} from './build.js';
import { inJsonSchema, suppliedClosures } from './closures.js';
import type { Shape } from './model.js';

const A = object({ fields: fields({ a: STRING }) });
const B = object({ fields: fields({ b: STRING }) });

describe('where the profile supplies a closure', () => {
  it('is the object itself where it stands alone, and is written as a closed object', () => {
    const [only, ...rest] = suppliedClosures(model(A));

    expect(rest).toEqual([]);
    expect(only).toEqual({ at: [], parts: 1, how: 'alone', roots: 'one' });
    expect(only && inJsonSchema(only)).toEqual({ can: true, as: 'a closed object' });
  });

  it('is nowhere under a closure the source states', () => {
    const BASE = at(named('Base'));
    const stated = model(closed(all(ref(BASE), ofObjects({ fields: fields({ extra: STRING }) }))), [
      [BASE, object({ fields: fields({ id: STRING }) })],
    ]);

    expect(suppliedClosures(stated)).toEqual([]);
  });

  it('is one closure over a definition and what is built on it', () => {
    const BASE = at(named('Base'));
    const built = model(all(ref(BASE), ofObjects({ fields: fields({ extra: STRING }) })), [
      [BASE, object({ fields: fields({ id: STRING }) })],
    ]);
    const [only] = suppliedClosures(built);

    expect(only).toEqual({ at: [], parts: 2, how: 'together', roots: 'one' });
    expect(only && inJsonSchema(only)).toEqual({
      can: true,
      as: 'a closure over the composition',
    });
  });

  it('is one a choice reaches, written over the whole choice', () => {
    const [only] = suppliedClosures(model({ kind: 'some', of: [A, B] }));

    expect(only).toEqual({ at: [], parts: 2, how: 'chosen', roots: 'one' });
    expect(only && inJsonSchema(only)).toEqual({
      can: true,
      as: 'a closure over the composition',
    });
  });

  it('cannot be written where two places in a schema describe one place in a value', () => {
    const nested = (key: string): Shape =>
      ofObjects({ fields: fields({ p: object({ fields: fields({ [key]: STRING }) }) }) });
    const found = suppliedClosures(model(all(nested('a'), nested('b'))));
    const inner = found.find((one) => one.at.length === 1);

    expect(inner).toEqual({
      at: [{ into: 'field', name: 'p' }],
      parts: 2,
      how: 'together',
      roots: 'several',
    });
    expect(inner && inJsonSchema(inner).can).toBe(false);
  });

  it('ends on a definition that refers to itself, and finds what is built on the root', () => {
    const CHILD = at(named('child'));
    const tree = model(object({ fields: fields({ name: STRING, child: ref(CHILD) }) }), [
      [CHILD, all(ref(ROOT), ofObjects({ fields: fields({ extra: EVERY }) }))],
    ]);

    expect(suppliedClosures(tree)).toEqual([
      { at: [], parts: 1, how: 'alone', roots: 'one' },
      { at: [{ into: 'field', name: 'child' }], parts: 2, how: 'together', roots: 'one' },
    ]);
  });

  it('finds a place that a definition which refers to itself reaches only after some turns', () => {
    const LIST = at(named('List'));
    const next = (shape: Shape): Shape => ofObjects({ fields: fields({ next: shape }) });
    const leaf = object({ fields: fields({ leaf: STRING }) });
    const value = model(all(ref(LIST), next(next(next(leaf)))), [
      [LIST, object({ fields: fields({ next: ref(LIST) }) })],
    ]);
    const steps = (count: number): readonly unknown[] =>
      Array.from({ length: count }, () => ({ into: 'field', name: 'next' }));

    expect(suppliedClosures(value)).toEqual([
      { at: [], parts: 2, how: 'together', roots: 'one' },
      { at: steps(1), parts: 2, how: 'together', roots: 'several' },
      { at: steps(2), parts: 2, how: 'together', roots: 'several' },
      { at: steps(3), parts: 2, how: 'together', roots: 'several' },
      { at: steps(4), parts: 1, how: 'alone', roots: 'one' },
    ]);
  });

  it('finds where two lists of different turns meet, round to where they begin again', () => {
    const TWO = at(named('Two'));
    const THREE = at(named('Three'));
    const next = (shape: Shape): Shape => ofObjects({ fields: fields({ next: shape }) });
    const value = model(all(ref(TWO), ref(THREE)), [
      [TWO, next(next(ref(TWO)))],
      [THREE, next(next(next(ref(THREE))))],
    ]);

    // The entry, and then the six ways a turn of two and a turn of three stand together.
    expect(suppliedClosures(value).map((one) => one.at.length)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('ends on a definition that is a choice of itself, and counts its one part once', () => {
    const LOOP = at(named('Loop'));
    const value = model(ref(LOOP), [[LOOP, { kind: 'some', of: [ref(LOOP), A] }]]);

    expect(suppliedClosures(value)).toEqual([{ at: [], parts: 1, how: 'chosen', roots: 'one' }]);
  });

  it('finds the objects that a closure over leftover keys and items describes', () => {
    const value = model({ kind: 'rest-of', over: EVERY, keys: A, items: B });

    expect(suppliedClosures(value)).toEqual([
      { at: [{ into: 'other-keys' }], parts: 1, how: 'alone', roots: 'one' },
      { at: [{ into: 'later-items' }], parts: 1, how: 'alone', roots: 'one' },
    ]);
  });
});
