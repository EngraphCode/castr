import { describe, expect, it } from 'vitest';

import { owedIn } from '../kinds.js';

import { CONTENT } from './content.js';

describe('P8d: content', () => {
  it('owes these kinds, and no other', () => {
    expect(owedIn(CONTENT)).toEqual([
      'Draft 2020-12 keyword contentEncoding',
      'Draft 2020-12 keyword contentMediaType',
      'Draft 2020-12 keyword contentSchema',
      'Draft-07 keyword contentEncoding',
      'Draft-07 keyword contentMediaType',
      'JSON Schema text JT-094',
      'JSON Schema text JT-096',
      'JSON Schema text JT-114',
      'JSON Schema text JT-130',
      'JSON Schema text JT-132',
    ]);
  });
});
