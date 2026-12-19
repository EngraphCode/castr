import { describe, expect, it } from 'vitest';

import { owedIn } from '../kinds.js';

import { NOTES_AND_LINKS } from './notes-and-links.js';

describe('P8b: notes and links', () => {
  it('owes these kinds, and no other', () => {
    expect(owedIn(NOTES_AND_LINKS)).toEqual([
      'Draft 2020-12 keyword $comment',
      'Draft-07 keyword $comment',
      'JSON Schema text JT-041',
      'OpenAPI schema vocabulary schema.externalDocs',
      'OpenAPI schema vocabulary external-docs.description',
      'OpenAPI schema vocabulary external-docs.url',
      'OpenAPI schema vocabulary external-docs[x-]',
    ]);
  });
});
