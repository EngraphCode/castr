import { describe, expect, it } from 'vitest';

import { owedIn } from '../kinds.js';

import { FORMS_OF_DATA } from './forms-of-data.js';

describe('P8k: forms of data', () => {
  it('owes these kinds, and no other', () => {
    expect(owedIn(FORMS_OF_DATA)).toEqual([
      'OpenAPI text OT-098',
      'OpenAPI text OT-107',
      'OpenAPI text OT-108',
      'OpenAPI text OT-117',
      'OpenAPI text OT-121',
    ]);
  });
});
