import { expect, it } from 'vitest';

import { lineStarts } from './lines.js';

it('a line ends at LF, at CRLF and at CR', () => {
  expect(lineStarts('a\nb\r\nc\rd')).toEqual([0, 2, 5, 7]);
  expect(lineStarts('')).toEqual([0]);
});
