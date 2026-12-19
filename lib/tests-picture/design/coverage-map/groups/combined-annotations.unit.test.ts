import { describe, expect, it } from 'vitest';

import { owedIn } from '../kinds.js';

import { COMBINED_ANNOTATIONS } from './combined-annotations.js';

describe('P8h: combined annotations', () => {
  it('owes these kinds, and no other', () => {
    expect(owedIn(COMBINED_ANNOTATIONS)).toEqual([
      'JSON Schema text JT-025',
      'JSON Schema text JT-026',
      'JSON Schema text JT-027',
      'JSON Schema text JT-051',
      'JSON Schema text JT-098',
      'JSON Schema text JT-099',
      'JSON Schema text JT-100',
      'JSON Schema text JT-134',
    ]);
  });
});
