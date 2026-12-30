import { describe, expect, it } from 'vitest';

import { owedIn } from '../kinds.js';

import { FORMATS } from './formats.js';

describe('P8c: formats', () => {
  it('owes nothing', () => {
    expect(owedIn(FORMATS)).toEqual([]);
  });
});
