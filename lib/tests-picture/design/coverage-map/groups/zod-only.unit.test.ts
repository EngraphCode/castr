import { describe, expect, it } from 'vitest';

import { owedIn } from '../kinds.js';

import { ZOD_ONLY } from './zod-only.js';

describe('P8g: zod only', () => {
  it('owes these kinds, and no other', () => {
    expect(owedIn(ZOD_ONLY)).toEqual([
      'Zod schema $ZodEnum',
      'Zod schema $ZodExactOptional',
      'Zod schema $ZodNonOptional',
      'Zod schema $ZodNumber',
      'Zod schema $ZodReadonly',
      'Zod schema $ZodRecord',
      'Zod schema $ZodTemplateLiteral',
      'Zod check $ZodCheckMultipleOf',
      'Zod check $ZodCheckProperties',
      'Zod check $ZodCheckProperty',
    ]);
  });
});
