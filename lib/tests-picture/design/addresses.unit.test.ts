import { describe, expect, it } from 'vitest';

import { PURPOSES } from './addresses.js';
import * as joined from './string-reasons/all.js';
import { ADDRESS } from './string-reasons/reason.js';
import type { Reasons } from './string-reasons/reason.js';

const ALL: readonly Reasons[] = Object.values(joined);

describe('the addresses a description holds', () => {
  it('each have one purpose, by the place that holds them', () => {
    const followed = ALL.flatMap(({ leaves }) =>
      Object.entries(leaves)
        .filter(([, reason]) => reason.why === 'grammar' && reason.grammar === ADDRESS)
        .map(([name]) => name),
    );
    // These have a grammar of their own: what identifies, what is got, and a template.
    const others = [
      'Documents.entry.from',
      'ResourceId[identified].as',
      'Server.address',
      'SourceDocument.from',
    ];

    expect(Object.keys(PURPOSES).sort()).toEqual([...followed, ...others].sort());
  });

  it('are of both kinds', () => {
    expect(PURPOSES['ResourceId[identified].as']).toBe('identifies');
    expect(PURPOSES['SourceDocument.from']).toBe('locates a document');
  });
});
