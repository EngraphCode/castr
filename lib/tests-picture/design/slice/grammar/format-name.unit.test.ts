import { describe, expect, it } from 'vitest';

import { isDefinedByJsonSchema } from './format-name.js';

describe('the name of a format', () => {
  it.each([
    ['date', true],
    ['relative-json-pointer', true],
    // The registry's, which a schema that stands alone does not mean by it.
    ['int32', false],
    ['int64', false],
    ['char', false],
    // Zod's alone.
    ['cuid', false],
    ['password', false],
    ['toString', false],
  ])('%s is one JSON Schema itself defines: %s', (name, isDefined) => {
    expect(isDefinedByJsonSchema(name)).toBe(isDefined);
  });
});
