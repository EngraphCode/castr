import { describe, expect, it } from 'vitest';

import { owedIn } from '../kinds.js';

import { FORMATS } from './formats.js';

describe('P8c: formats', () => {
  it('owes these kinds, and no other', () => {
    expect(owedIn(FORMATS)).toEqual([
      'Draft 2020-12 keyword format',
      'Draft-07 keyword format',
      'Zod schema $ZodNumberFormat',
      'Zod schema $ZodStringFormat',
      'Zod check $ZodCheckNumberFormat',
      'Zod check $ZodCheckStringFormat',
      'JSON Schema text JT-085',
      'JSON Schema text JT-087',
      'JSON Schema text JT-126',
    ]);
  });
});
