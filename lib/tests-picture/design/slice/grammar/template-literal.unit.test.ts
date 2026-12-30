import { describe, expect, it } from 'vitest';

import type { Piece } from '../../model.js';

import { textsJoined } from './template-literal.js';

const VALUE: Piece = { piece: 'value', shape: { kind: 'every' }, presence: 'required' };

function text(of: string): Piece {
  return { piece: 'text', text: of };
}

describe('the texts of a template', () => {
  it('are one where they stand side by side, and none where they say nothing', () => {
    const given = [text(''), text('a'), text(''), text('b'), VALUE, text(''), VALUE, text('c')];

    expect(textsJoined(given)).toEqual([text('ab'), VALUE, VALUE, text('c')]);
  });

  it('are none where every one is empty', () => {
    expect(textsJoined([text(''), text('')])).toEqual([]);
  });
});
