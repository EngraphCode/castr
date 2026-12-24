import { describe, expect, it } from 'vitest';

import { owedIn } from '../kinds.js';

import { NOTES_AND_LINKS } from './notes-and-links.js';

describe('P8b: notes and links', () => {
  it('owes nothing', () => {
    expect(owedIn(NOTES_AND_LINKS)).toEqual([]);
  });
});
