import { describe, expect, it } from 'vitest';

import { owedIn } from '../kinds.js';

import { UNDEFINED_KEYWORDS } from './undefined-keywords.js';

describe('P8i: undefined keywords', () => {
  it('owes these kinds, and no other', () => {
    expect(owedIn(UNDEFINED_KEYWORDS)).toEqual([
      'Draft 2020-12 name outside its vocabularies dependencies',
      'Draft 2020-12 name outside its vocabularies $recursiveAnchor',
      'Draft 2020-12 name outside its vocabularies $recursiveRef',
      'OpenAPI text OT-114',
    ]);
  });
});
