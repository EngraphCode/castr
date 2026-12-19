import { describe, expect, it } from 'vitest';

import { owedIn } from '../kinds.js';

import { XML } from './xml.js';

describe('P8f: xml', () => {
  it('owes nothing', () => {
    expect(owedIn(XML)).toEqual([]);
  });
});
