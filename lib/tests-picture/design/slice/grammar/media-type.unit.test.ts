import { describe, expect, it } from 'vitest';

import { printMediaType, readMediaType } from './media-type.js';

describe('a media type', () => {
  it.each<[string, string, string, Record<string, string>]>([
    ['application/json', 'application', 'json', {}],
    ['*/*', '*', '*', {}],
    ['text/*', 'text', '*', {}],
    ['application/vnd.a-b+json', 'application', 'vnd.a-b+json', {}],
    ['text/plain;charset=UTF-8', 'text', 'plain', { charset: 'UTF-8' }],
    ['multipart/mixed;boundary="a b";x=""', 'multipart', 'mixed', { boundary: 'a b', x: '' }],
    ['a/b;c="\\"\\\\é"', 'a', 'b', { c: '"\\é' }],
  ])('%s is its parts, which print as it', (text, type, subtype, parameters) => {
    const value = { type, subtype, parameters: new Map(Object.entries(parameters)) };

    expect(readMediaType(text)).toEqual({ ok: true, value });
    expect(printMediaType(value)).toBe(text);
  });

  it.each([
    ['Application/JSON', 'application/json'],
    ['text/plain ; Charset="utf-8" ;', 'text/plain;charset=utf-8'],
    ['a/b;c="\\d"', 'a/b;c=d'],
  ])('%s is another text of %s', (text, printed) => {
    const read = readMediaType(text);

    expect(read.ok && printMediaType(read.value)).toBe(printed);
  });

  it.each([
    ['', 0],
    ['json', 4],
    ['/json', 0],
    ['application/', 12],
    ['*/json', 2],
    [' a/b', 0],
    ['a/b c', 4],
    ['a/b/c', 3],
    ['a/b;c', 5],
    ['a/b;c=', 6],
    ['a/b;c = d', 5],
    ['a/b;c="d', 8],
    ['a/b;c="\n"', 8],
    ['a/b;c=d;C=e', 8],
    ['á/b', 0],
  ])('is refused in %j at offset %i', (text, at) => {
    expect(readMediaType(text)).toMatchObject({ ok: false, error: { at } });
  });
});
