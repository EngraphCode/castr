import { describe, expect, it } from 'vitest';

import { nodeAt, readPointer, targetOf } from './pointer.js';
import { readText } from './source.js';
import type { SourceNode, TextNode } from './source.js';

function rootOf(text: string): SourceNode {
  const read = readText(text, 'json');
  if (!read.ok) {
    throw new Error(JSON.stringify(read.error));
  }
  return read.value;
}

describe('a JSON Pointer', () => {
  it.each([
    ['', []],
    ['/', ['']],
    ['/foo/0', ['foo', '0']],
    ['/a~1b', ['a/b']],
    ['/m~0n', ['m~n']],
    ['/~01', ['~1']],
    ['/a//b/', ['a', '', 'b', '']],
    ['/c%d', ['c%d']],
  ])('reads %j', (text, steps) => {
    expect(readPointer(text)).toEqual({ ok: true, value: steps });
  });

  it.each([
    ['a/b', 0],
    ['/a~2', 2],
    ['/a~', 2],
    ['/~/b', 1],
  ])('refuses %j at offset %i', (text, at) => {
    expect(readPointer(text)).toMatchObject({ ok: false, error: { at } });
  });

  it('finds a member or an item, and nothing by an index written another way', () => {
    const root = rootOf('{"a": ["x", "y"], "01": 1}');
    expect(nodeAt(root, [])).toBe(root);
    expect(nodeAt(root, ['a', '1'])).toMatchObject({ value: 'y' });
    expect(nodeAt(root, ['01'])).toMatchObject({ value: 1 });
    for (const steps of [['a', '01'], ['a', '2'], ['a', '-'], ['a', '1', 'z'], ['toString']]) {
      expect(nodeAt(root, steps)).toBeUndefined();
    }
  });
});

describe('a reference', () => {
  function parts(reference: string): readonly [SourceNode, TextNode] {
    const root = rootOf(`{"defs": {"a/b": 1, "m~n": 2},\n "$ref": ${JSON.stringify(reference)}}`);
    const node = nodeAt(root, ['$ref']);
    if (node?.kind !== 'string') {
      throw new Error('the reference was not read');
    }
    return [root, node];
  }

  it.each([
    ['#/defs/a~1b', ['defs', 'a/b']],
    ['#/defs/m~0n', ['defs', 'm~n']],
    ['#', []],
  ])('finds the target of %s', (reference, steps) => {
    expect(targetOf(...parts(reference))).toMatchObject({ ok: true, value: { place: { steps } } });
  });

  const place = { steps: ['$ref'], where: { line: 2, column: 10 } };

  it.each(['#/defs/c', '#/defs/a~2b'])('refuses %s, which has no target, at its place', (text) => {
    expect(targetOf(...parts(text))).toMatchObject({
      ok: false,
      error: [{ kind: 'NOT-READ', case: 'reference with no target', place }],
    });
  });

  it.each(['other.json#/defs', '', '#anchor', '#/defs/a%7E1b'])('leaves %j unbuilt', (text) => {
    expect(targetOf(...parts(text))).toMatchObject({
      ok: false,
      error: [{ kind: 'NOT-YET-BUILT', place }],
    });
  });
});
