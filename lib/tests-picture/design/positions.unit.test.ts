import { describe, expect, it } from 'vitest';

import { DOCUMENT, at, identified, named } from './build.js';
import type { DefinitionId } from './model.js';
import { positionsOf } from './positions.js';

function listOf(...ids: readonly DefinitionId[]): readonly { readonly id: DefinitionId }[] {
  return ids.map((id) => ({ id }));
}

function media(parameters: readonly (readonly [string, string])[]): DefinitionId {
  const range = { type: 'text', subtype: 'html', parameters: new Map(parameters) };
  return at({ step: 'media', range });
}

describe('the positions of what is at a place', () => {
  it('are all of them, in order', () => {
    const list = listOf(at(named('A')), at(named('B')), at(named('A')));

    expect(positionsOf(list, at(named('A')))).toEqual([0, 2]);
    expect(positionsOf(list, at(named('C')))).toEqual([]);
  });

  it('do not hang on the order in which a step or a media type was made', () => {
    const step = { name: 'A', step: 'named' } as const;
    const list = listOf(
      { place: [step], resource: DOCUMENT },
      media([
        ['a', '1'],
        ['b', '2'],
      ]),
    );

    expect(positionsOf(list, at(named('A')))).toEqual([0]);
    const around = media([
      ['b', '2'],
      ['a', '1'],
    ]);
    expect(positionsOf(list, around)).toEqual([1]);
  });

  it('are not those of a place that differs in one thing, or goes further', () => {
    const list = listOf(
      media([['a', '1']]),
      at(named('A'), { step: 'position', index: 1 }),
      at({ step: 'field', name: 'A' }),
    );

    expect(positionsOf(list, media([['a', '2']]))).toEqual([]);
    expect(positionsOf(list, media([]))).toEqual([]);
    expect(positionsOf(list, at(named('A')))).toEqual([]);
    expect(positionsOf(list, at(named('A'), { step: 'position', index: 2 }))).toEqual([]);
    expect(
      positionsOf(list, { ...at({ step: 'field', name: 'A' }), resource: identified('b') }),
    ).toEqual([]);
  });
});
