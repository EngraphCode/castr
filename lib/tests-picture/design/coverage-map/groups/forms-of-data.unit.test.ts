import { describe, expect, it } from 'vitest';

import { owedIn } from '../kinds.js';

import { FORMS_OF_DATA } from './forms-of-data.js';

describe('P8k: forms of data', () => {
  it('owes nothing', () => {
    expect(owedIn(FORMS_OF_DATA)).toEqual([]);
  });
});
