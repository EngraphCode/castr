/**
 * How the files of expectations, one for each family of constructs, become the one
 * record a generator is held to.
 */

import { describe, it, expect } from 'vitest';

import { joinFamilies, recordedCells, type FamilyExpectations } from './expectations.js';

const strings: FamilyExpectations = {
  'Zod validators decide': { right: ['keyword:maxLength'], wrong: ['keyword:pattern'] },
  'TypeScript types decide': { right: ['keyword:maxLength', 'keyword:pattern'] },
};
const arrays: FamilyExpectations = {
  'Zod validators decide': { refused: ['keyword:contains'] },
};

describe('the families of one generator, joined', () => {
  it('hold every row of every family, in the column it was recorded for', () => {
    const joined = joinFamilies([strings, arrays]);

    expect(joined['Zod validators decide']).toEqual({
      'keyword:maxLength': 'right',
      'keyword:pattern': 'wrong',
      'keyword:contains': 'refused',
    });
    expect(joined['TypeScript types decide']).toEqual({
      'keyword:maxLength': 'right',
      'keyword:pattern': 'right',
    });
    expect(joined['endpoint definitions hold']).toEqual({});
  });

  it('are refused where two of them record one row in one column', () => {
    expect(() => joinFamilies([strings, strings])).toThrow(
      'keyword:maxLength is recorded twice in "Zod validators decide"',
    );
  });

  it('leave another generator with a record of its own', () => {
    const one = joinFamilies([strings]);
    const another = joinFamilies([arrays]);

    expect(Object.keys(one['Zod validators decide'])).not.toContain('keyword:contains');
    expect(another['Zod validators decide']).toEqual({ 'keyword:contains': 'refused' });
  });
});

describe('the cells of a run, as they are recorded', () => {
  it('leave out only the rows that are missing', () => {
    const cells = new Map([
      ['a', { verdict: 'right', detail: '' } as const],
      ['b', { verdict: 'missing', detail: 'nothing' } as const],
      ['c', { verdict: 'crashed', detail: 'a fault' } as const],
    ]);

    expect(recordedCells(cells)).toEqual({ a: 'right', c: 'crashed' });
  });
});
