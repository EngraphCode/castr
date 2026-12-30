import { expect, it } from 'vitest';

import { valuesOnLines } from './value-lines.js';

it('each line that holds something is a value', () => {
  expect(valuesOnLines('a=1, 2\nb=3\r\nc')).toEqual(['a=1, 2', 'b=3', 'c']);
  expect(valuesOnLines('a\n\nb\n')).toEqual(['a', 'b']);
  expect(valuesOnLines('')).toEqual([]);
});
