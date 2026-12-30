/**
 * The fixed texts of a template literal, as far as two spellings of one template are told to be
 * the same: where a text is cut says nothing.
 */

import type { Piece } from '../../model.js';
import { nothingElse } from '../../nothing-else.js';

/** The same pieces with texts side by side made one text, and with no text of nothing. */
export function textsJoined(pieces: readonly Piece[]): readonly Piece[] {
  const made: Piece[] = [];
  let text = '';
  const endText = (): void => {
    if (text !== '') {
      made.push({ piece: 'text', text });
      text = '';
    }
  };
  for (const piece of pieces) {
    if (piece.piece === 'text') {
      const { piece: _piece, text: next, ...left } = piece;
      nothingElse(left);
      text += next;
    } else {
      endText();
      made.push(piece);
    }
  }
  endText();
  return made;
}
