import { describe, expect, it } from 'vitest';

import { kindOfPathsKey, readTemplate } from './path-template.js';

describe('a templated address', () => {
  it('is its text and its variables, beside the text it was read from', () => {
    expect(readTemplate('/subjects/{subject}/key-stages')).toEqual({
      ok: true,
      value: {
        template: '/subjects/{subject}/key-stages',
        path: [
          { part: 'text', text: '/subjects/' },
          { part: 'variable', name: 'subject' },
          { part: 'text', text: '/key-stages' },
        ],
      },
    });
  });

  it.each([
    ['text alone', '/', [{ part: 'text', text: '/' }]],
    ['nothing', '', []],
    [
      'variables side by side',
      '{a}{b}',
      [
        { part: 'variable', name: 'a' },
        { part: 'variable', name: 'b' },
      ],
    ],
  ])('may be %s', (_name, template, path) => {
    expect(readTemplate(template)).toEqual({ ok: true, value: { template, path } });
  });

  it.each([
    ['/a}', 2, 'a variable closes that was not opened'],
    ['/{a', 1, 'a variable opens and is not closed'],
    ['/{a{b}}', 1, 'a variable opens and is not closed'],
    ['/{}', 1, 'a variable has no name'],
  ])('is refused in %s, at the character', (template, at, why) => {
    expect(readTemplate(template)).toEqual({ ok: false, error: { at, why } });
  });
});

it.each([
  ['/', 'path'],
  ['/a/{b}', 'path'],
  ['x-a', 'extension'],
  ['x-', 'extension'],
  ['x', 'neither'],
  ['X-a', 'neither'],
  ['a/b', 'neither'],
  ['', 'neither'],
] as const)('the key %j of the paths is a key of this kind: %s', (key, kind) => {
  expect(kindOfPathsKey(key)).toBe(kind);
});
