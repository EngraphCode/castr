import { describe, expect, it } from 'vitest';

import { misplaced, owedIn } from './kinds.js';

describe('where the kinds of a list are placed', () => {
  it('is right where each kind is in one part of the map', () => {
    expect(
      misplaced(
        ['a', 'b'],
        [
          { kind: 'b', part: 'P1' },
          { kind: 'a', part: 'settled' },
        ],
      ),
    ).toEqual([]);
  });

  it('is wrong where a kind is in two parts', () => {
    expect(
      misplaced(
        ['a'],
        [
          { kind: 'a', part: 'P1' },
          { kind: 'a', part: 'P2' },
        ],
      ),
    ).toEqual(['a: in P1 and P2']);
  });

  it('is wrong where a kind is in no part', () => {
    expect(misplaced(['a'], [])).toEqual(['a: in no part']);
  });

  it('is wrong where an entry is for a kind that is gone', () => {
    expect(misplaced([], [{ kind: 'a', part: 'P1' }])).toEqual(['a: in P1, and it is no kind']);
  });
});

describe('what a group owes', () => {
  it('is each kind not yet held or held in part, and no other', () => {
    const kinds = {
      'Zod check': {
        a: { owed: 'all of it' },
        b: { held: ['Shape'] },
        c: { held: ['Shape'], owed: 'a part of it' },
        d: { refused: 'SPEC-P-1' },
      },
    };

    expect(owedIn({ unit: 'P1', kinds })).toEqual(['Zod check a', 'Zod check c']);
  });
});
