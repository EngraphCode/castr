import { describe, expect, it } from 'vitest';

import { owedIn } from '../kinds.js';

import { DISCRIMINATOR } from './discriminator.js';

describe('P8e: discriminator', () => {
  it('owes these kinds, and no other', () => {
    expect(owedIn(DISCRIMINATOR)).toEqual([
      'Zod schema $ZodDiscriminatedUnion',
      'OpenAPI text OT-122',
      'OpenAPI text OT-124',
      'OpenAPI text OT-125',
      'OpenAPI schema vocabulary schema.discriminator',
      'OpenAPI schema vocabulary discriminator.propertyName',
      'OpenAPI schema vocabulary discriminator.mapping',
      'OpenAPI schema vocabulary discriminator.defaultMapping',
      'OpenAPI schema vocabulary discriminator[x-]',
    ]);
  });
});
