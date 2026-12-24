/** A source refers to a thing by its address: each such reference is an edge to one thing. */

import { describe, expect, it } from 'vitest';

import { at, named } from '../build.js';
import { definitionAt, faultsIn, partsOf } from '../root.js';
import type { Root } from '../root.js';

import { A1, A10, A12, A13, A2, A3 } from './by-address.js';

const FRAGMENTS: Readonly<Record<string, Root>> = { A1, A2, A3, A10, A12, A13 };

describe('a reference by address', () => {
  it.each(Object.entries(FRAGMENTS))('%s holds together', (_name, root) => {
    expect(faultsIn(root)).toEqual([]);
  });

  it.each([
    ['A1', A1, 'shape'],
    ['A2', A2, 'parameter'],
    ['A2', A2, 'response'],
    ['A3', A3, 'path-item'],
    ['A12', A12, 'shape'],
    ['A13', A13, 'shape'],
    ['A13', A13, 'operation'],
  ] as const)(
    '%s points at what it refers to: without it, the edge is found (%#)',
    (_n, root, kind) => {
      const without: Root = {
        ...root,
        definitions: { ...root.definitions, [kind]: root.definitions[kind].slice(0, -1) },
      };

      expect(faultsIn(without)).toContainEqual(
        expect.objectContaining({ fault: 'dangling', kind }),
      );
    },
  );

  it('A3 keeps the name a path’s item is filed under', () => {
    const [path] = A3.entry.entry === 'api' ? (A3.entry.api.paths ?? []) : [];

    expect(path?.item.edge.target).toEqual({
      state: 'resolved',
      to: at({ step: 'part', kind: 'path-item', name: 'Pets' }),
    });
  });

  it('A10 keeps each name as its source wrote it', () => {
    expect(A10.definitions.shape.map(({ id }) => id)).toEqual([
      at(named('pet.v2-draft')),
      at(named('class')),
    ]);
  });

  it('A12 replaces the words of a parameter for one use, and adds to those of a schema', () => {
    const [operation] = A12.definitions.operation;
    const [parameter] = partsOf(A12.definitions.parameter);
    const [media] = A12.definitions.media;

    expect(operation?.is.parameters[0]?.instead).toEqual({
      description: 'Page size for this list',
    });
    expect(parameter?.is.description).toBe('Page size');
    expect(media?.is.whole).toMatchObject({ kind: 'said', said: { description: 'here' } });
    expect(definitionAt(A12, 'shape', at(named('T')))?.is).toMatchObject({
      said: { description: 'there' },
    });
  });

  it('A13 has the link at a response lead back to the operation it answers', () => {
    const [follow] = partsOf(A13.definitions.follow);

    expect(follow?.is.operation.target).toEqual({
      state: 'resolved',
      to: A13.definitions.operation[0]?.id,
    });
  });
});
