import { describe, expect, it } from 'vitest';

import type { Runtime } from '../../types/runtime.js';

import { holdsRuntime, printRuntime, readRuntime } from './runtime.js';

describe('a runtime expression', () => {
  it.each([
    ['$url', { from: 'url' }],
    ['$method', { from: 'method' }],
    ['$statusCode', { from: 'status' }],
    ['$request.header.X-A', { from: 'request', part: { of: 'header', name: 'X-A' } }],
    ['$request.query.a.b', { from: 'request', part: { of: 'query', name: 'a.b' } }],
    ['$request.path.id', { from: 'request', part: { of: 'path', name: 'id' } }],
    ['$response.body', { from: 'response', part: { of: 'body', steps: [] } }],
    ['$response.body#/1', { from: 'response', part: { of: 'body', steps: ['1'] } }],
    ['$response.body#/a~1b/c.d', { from: 'response', part: { of: 'body', steps: ['a/b', 'c.d'] } }],
    ['$request.query.', { from: 'request', part: { of: 'query', name: '' } }],
    ['$request.query.a}#b', { from: 'request', part: { of: 'query', name: 'a}#b' } }],
    ['$response.body#/', { from: 'response', part: { of: 'body', steps: [''] } }],
  ] satisfies [string, Runtime][])(
    '%s is read, each step into a body as text, and printed as it was',
    (text, runtime) => {
      expect(readRuntime(text)).toEqual(runtime);
      expect(printRuntime(runtime)).toBe(text);
    },
  );

  it.each(['', 'a b'])('has no text where the name of a header is "%s", no token', (name) => {
    expect(printRuntime({ from: 'request', part: { of: 'header', name } })).toBeUndefined();
  });

  it.each([
    '',
    '$',
    'url',
    '$URL',
    '$url.a',
    '$response',
    '$response.',
    '$response.header.a b',
    '$response.header.',
    '$response.cookie.a',
    '$response.body.a',
    '$response.body#a',
    '$response.body#/~2',
  ])('is not what "%s" is', (text) => {
    expect(readRuntime(text)).toBeUndefined();
  });

  it('is held by a text only in braces', () => {
    const held = ['{$url}', 'a{b}{$url}', '{{$request.path.id}/c'];
    const not = ['', '$url', 'a $url', '{$url', '$url}', '{url}', '{$other}'];

    expect(held.map(holdsRuntime)).toEqual(held.map(() => true));
    expect(not.map(holdsRuntime)).toEqual(not.map(() => false));
  });
});
