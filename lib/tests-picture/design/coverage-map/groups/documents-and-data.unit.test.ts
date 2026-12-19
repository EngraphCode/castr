import { describe, expect, it } from 'vitest';

import { owedIn } from '../kinds.js';

import { DOCUMENTS_AND_DATA } from './documents-and-data.js';

describe('P8j: documents and data', () => {
  it('owes these kinds, and no other', () => {
    expect(owedIn(DOCUMENTS_AND_DATA)).toEqual([
      'OpenAPI text OT-003',
      'OpenAPI text OT-014',
      'OpenAPI text OT-017',
      'OpenAPI text OT-034',
      'OpenAPI text OT-076',
      'OpenAPI text OT-082',
    ]);
  });
});
