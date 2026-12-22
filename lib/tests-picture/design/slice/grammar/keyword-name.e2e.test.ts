/**
 * The keywords are compared with those of JSON Schema's pinned meta-schemas, which are read from
 * the repository, so this is an end-to-end test.
 */

import { describe, expect, it } from 'vitest';

import { DIALECT_2020_12_OWN_NAMES, DRAFT_2020_12 } from '../../coverage.js';

import { isKeywordOfJsonSchema } from './keyword-name.js';

describe('the name of a keyword', () => {
  it('is one JSON Schema defines for every keyword of its vocabularies', () => {
    const keywords = Object.keys(DRAFT_2020_12);

    expect(keywords).toHaveLength(57);
    expect(keywords.filter((name) => !isKeywordOfJsonSchema(name))).toEqual([]);
  });

  it('is none for what its dialect names and no vocabulary defines, nor for any other', () => {
    const others = Object.keys(DIALECT_2020_12_OWN_NAMES);

    expect([...others, 'nullable', 'x-a', 'toString'].filter(isKeywordOfJsonSchema)).toEqual([]);
  });
});
