import { describe, expect, it } from 'vitest';

import { printPointer, readPointer, stepOfIndex } from './pointer.js';

describe('a JSON Pointer', () => {
  it.each([
    ['', []],
    ['/', ['']],
    ['/foo/0', ['foo', stepOfIndex(0)]],
    ['/a~1b', ['a/b']],
    ['/m~0n', ['m~n']],
    ['/~01', ['~1']],
    ['/a//b/', ['a', '', 'b', '']],
    ['/c%d', ['c%d']],
    ['/\ud800é😀', ['\ud800é😀']],
  ])('%j is read as its steps, which print as it', (text, steps) => {
    expect(readPointer(text)).toEqual({ ok: true, value: steps });
    expect(printPointer(steps)).toBe(text);
  });

  it.each([
    ['a/b', 0],
    ['/a~2', 2],
    ['/a~', 2],
    ['/~/b', 1],
  ])('is refused in %j at offset %i', (text, at) => {
    expect(readPointer(text)).toMatchObject({ ok: false, error: { at } });
  });
});
