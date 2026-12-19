import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { nodeAt } from './pointer.js';
import { notRead, notYetBuilt, readText } from './source.js';
import type { Place, Steps } from '../../types/place.js';
import type { Read, Rejection, SourceNode } from './source.js';

function valueOf<T>(read: Read<T>): T {
  if (!read.ok) {
    throw new Error(JSON.stringify(read.error));
  }
  return read.value;
}

function refusalsOf<T>(read: Read<T>): readonly Rejection[] {
  if (read.ok) {
    throw new Error('read, where a refusal was expected');
  }
  return read.error;
}

function placed(line: number, column: number, steps: Steps = []): Place {
  return { steps, where: { line, column } };
}

function placeIn(text: string, steps: Steps): Place | undefined {
  return nodeAt(valueOf(readText(text, 'yaml')), steps)?.place;
}

/** The node as `JSON.parse` gives it. */
function plain(node: SourceNode): unknown {
  switch (node.kind) {
    case 'null':
      return null;
    case 'boolean':
    case 'number':
    case 'string':
      return node.value;
    case 'array':
      return node.items.map(plain);
    case 'object':
      return Object.fromEntries([...node.members].map(([key, member]) => [key, plain(member)]));
  }
}

function withDescendants(node: SourceNode): readonly SourceNode[] {
  switch (node.kind) {
    case 'array':
      return [node, ...node.items.flatMap(withDescendants)];
    case 'object':
      return [node, ...[...node.members.values()].flatMap(withDescendants)];
    default:
      return [node];
  }
}

function nested(depth: number): string {
  return `${'['.repeat(depth)}1${']'.repeat(depth)}`;
}

describe('a rejection says where', () => {
  const text = '{\n  "paths": {\n    "/a/{b}": { "get": 7 }\n  }\n}';

  it('gives the line, the column and the pointer steps of a bad value', () => {
    const bad = nodeAt(valueOf(readText(text, 'json')), ['paths', '/a/{b}', 'get']);
    if (bad === undefined) {
      throw new Error('the value was not read');
    }
    const place = placed(3, 24, ['paths', '/a/{b}', 'get']);
    expect(notYetBuilt(bad, 'operation', 'not an object').error).toEqual([
      {
        stage: 'read',
        kind: 'NOT-YET-BUILT',
        at: place,
        why: { of: 'operation', because: 'not an object' },
      },
    ]);
    expect(notRead(bad, 'validity', 'not an object').error).toEqual([
      {
        stage: 'read',
        kind: 'NOT-READ',
        at: place,
        why: { of: 'validity', because: 'not an object' },
      },
    ]);
  });

  it.each([
    ['LF', 'a: 1\nb: 2'],
    ['CRLF', 'a: 1\r\nb: 2'],
    ['CR', 'a: 1\rb: 2'],
  ])('ends a line at %s', (_name, lines) => {
    expect(placeIn(lines, ['b'])).toEqual(placed(2, 4, ['b']));
  });

  it('counts columns in UTF-16 units, from the opening quote', () => {
    expect(placeIn('["\u{1F600}", "b"]', ['1'])).toEqual(placed(1, 8, ['1']));
  });

  it('places a value that is not written at what stands before it', () => {
    expect(placeIn('a: 1\nb:\n', ['b'])).toEqual(placed(2, 1, ['b']));
  });
});

describe('what is read', () => {
  it('reads JSON as JSON.parse does, with every node found at its own steps', () => {
    const oak = readFileSync(
      new URL(
        '../../../../tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json',
        import.meta.url,
      ),
      'utf8',
    );
    const root = valueOf(readText(oak, 'json'));
    expect(plain(root)).toStrictEqual(JSON.parse(oak));
    const nodes = withDescendants(root);
    expect(nodes.length).toBeGreaterThan(5000);
    expect(nodes.filter((node) => nodeAt(root, node.place.steps) !== node)).toEqual([]);

    const lines = oak.split('\n');
    const opening = (node: SourceNode): string | undefined =>
      node.place.where === 'given as a value'
        ? undefined
        : lines[node.place.where.line - 1]?.[node.place.where.column - 1];
    const strings = nodes.filter((node) => node.kind === 'string');
    const objects = nodes.filter((node) => node.kind === 'object');
    expect(new Set(strings.map(opening))).toEqual(new Set(['"']));
    expect(new Set(objects.map(opening))).toEqual(new Set(['{']));
  });

  it.each([
    '"\\ud83d\\ude00\\/\\u2028\\n"',
    '{"__proto__": 1, "": [], "a b": {}}',
    '[0, -0, 1E5, 1e-7, -2.50, true, false, null, "true", "1", ""]',
    `{"${'k'.repeat(1100)}":\t1}`,
    ' \n{"a"\n:\n1\n,"b":[\n]}\r\n ',
    '{"a": "# no comment", "b": "---", "<<": {"c": 1}, "\\u0000": "\\ud800"}',
    '"\u007f"',
  ])('reads %s as JSON.parse does', (text) => {
    expect(plain(valueOf(readText(text, 'json')))).toStrictEqual(JSON.parse(text));
  });

  it('keeps a number as it is written', () => {
    const root = valueOf(readText('[1.50, 12345678901234567890]', 'json'));
    expect(nodeAt(root, ['0'])).toMatchObject({ kind: 'number', text: '1.50', value: 1.5 });
    expect(nodeAt(root, ['1'])).toMatchObject({ kind: 'number', text: '12345678901234567890' });
  });

  it('reads YAML, a plain key as its text', () => {
    const root = valueOf(
      readText("200: ok\n'on': no\nlong: |\n  two\n  lines\nword: Infinity\n", 'yaml'),
    );
    expect(plain(root)).toEqual({ '200': 'ok', on: 'no', long: 'two\nlines\n', word: 'Infinity' });
  });
});

describe('what is refused', () => {
  it.each([
    ['text that stops being well formed', '{"a": 1,\n "b" 2}', 2, 6],
    ['text that ends early', '{"a": 1', 1, 8],
  ])('refuses %s, at its place', (_name, text, line, column) => {
    expect(refusalsOf(readText(text, 'yaml'))).toMatchObject([
      { kind: 'NOT-READ', at: placed(line, column), why: { of: 'not well formed' } },
    ]);
  });

  it.each([
    ['a missing comma', '{"a":1 "b":2}', placed(1, 6, ['a'])],
    ['a key alone', '{"a"}', placed(1, 2, ['a'])],
    ['a key with no value', '{"a":}', placed(1, 2, ['a'])],
    ['a leading zero', '{"a":\n 01}', placed(2, 2, ['a'])],
    ['a plain key', '{a: 1}', placed(1, 2, ['a'])],
    ['a word', '[true, yes]', placed(1, 8, ['1'])],
    ['an anchor', '[1, &x 1]', placed(1, 8, ['1'])],
    ['a single quote', "[1, 'a']", placed(1, 5, ['1'])],
    ['a block', '- 1', placed(1, 1)],
    ['a missing bracket', '[1,\n2', placed(2, 2)],
    ['a trailing comma', '[1,]', placed(1, 1)],
    ['a comment', '[1] # one', placed(1, 1)],
    ['an escape only YAML has', '["\\x41"]', placed(1, 1)],
    ['empty text', '', placed(1, 1)],
    ['two documents', '1\n---\n2', placed(1, 1)],
  ])('does not read %s as JSON', (_name, text, place) => {
    expect(() => JSON.parse(text)).toThrow(SyntaxError);
    expect(refusalsOf(readText(text, 'json'))).toMatchObject([
      { kind: 'NOT-READ', at: place, why: { of: 'not well formed' } },
    ]);
  });

  it('reads every character JSON takes as it stands', () => {
    const refused = Array.from({ length: 0x10000 }, (_, unit) => String.fromCharCode(unit))
      .filter((character) => character >= ' ' && character !== '"' && character !== '\\')
      .filter((character) => {
        const read = readText(`"${character}"`, 'json');
        return !(read.ok && read.value.kind === 'string' && read.value.value === character);
      });
    expect(refused).toEqual([]);
  });

  it.each(['1.1', '1.3', '1.0', '2.0'])('leaves YAML %s unbuilt, and reads YAML 1.2', (version) => {
    expect(refusalsOf(readText(`%YAML ${version}\n---\na: yes`, 'yaml'))).toMatchObject([
      { kind: 'NOT-YET-BUILT', at: placed(1, 1), why: { of: 'YAML versions other than 1.2' } },
    ]);
    expect(readText('%YAML 1.2\n---\na: yes', 'yaml').ok).toBe(true);
  });

  it('refuses a duplicate key at the second one, however it is written', () => {
    expect(refusalsOf(readText('{"x": {"a": 1,\n  "\\u0061": 2}}', 'json'))).toMatchObject([
      { kind: 'NOT-READ', at: placed(2, 3, ['x', 'a']), why: { of: 'not well formed' } },
    ]);
  });

  it.each([
    ['an alias', 'a: 1\nb: *x', placed(2, 4, ['b'])],
    ['an anchor', 'a: &x 1', placed(1, 7, ['a'])],
    ['an explicit tag', 'a: !!str 1', placed(1, 10, ['a'])],
    ['a key that is not a scalar', '? [k]\n: 2', placed(1, 3)],
    ['an infinity', 'a: .inf', placed(1, 4, ['a'])],
    ['a number beyond a double', '[1e999]', placed(1, 2, ['0'])],
    ['a negative number beyond a double', '[-1e999]', placed(1, 2, ['0'])],
    ['empty text', '', placed(1, 1)],
    ['a second document', '1\n---\n2', placed(3, 1)],
  ])('leaves %s unbuilt, at its place', (_name, text, place) => {
    expect(refusalsOf(readText(text, 'yaml'))).toMatchObject([
      { kind: 'NOT-YET-BUILT', at: place },
    ]);
  });

  it('reads 100 levels, the document and the scalar among them, and leaves the next unbuilt', () => {
    expect(readText(nested(98), 'json').ok).toBe(true);
    expect(refusalsOf(readText(nested(99), 'json'))).toMatchObject([
      { kind: 'NOT-YET-BUILT', at: placed(1, 100) },
    ]);
  });

  it('tells depth from a fault by where each stands, whatever the parser says of it', () => {
    const lists = (depth: number): string => `${'- '.repeat(depth)}1`;
    const keys = Array.from({ length: 100 }, (_, depth) => `${' '.repeat(depth)}a:`).join('\n');
    const tooDeep = { kind: 'NOT-YET-BUILT', why: { of: 'deeper nesting' } };
    const bad = { kind: 'NOT-READ', why: { of: 'not well formed' } };

    expect(readText(lists(98), 'yaml').ok).toBe(true);
    expect(refusalsOf(readText(lists(99), 'yaml'))).toMatchObject([tooDeep]);
    expect(refusalsOf(readText(`${'['.repeat(99)}[a]: 1`, 'yaml'))).toMatchObject([tooDeep]);
    expect(refusalsOf(readText(keys, 'yaml'))).toMatchObject([tooDeep]);
    expect(refusalsOf(readText(`${'['.repeat(50)}1`, 'yaml'))).toMatchObject([bad]);
    expect(refusalsOf(readText(`${'['.repeat(98)}"\\q"`, 'yaml'))).toMatchObject([bad]);
  });

  it.each([
    '%YAML 2\n---\n1',
    '%YAML x.y\n---\n1',
    '%YAML 1.2 3\n---\n1',
    '%YAML 1.2\n%YAML 2.0\n---\n1',
    'a: "\n%YAML 2.0\n---',
  ])('does not take %j for another version of YAML', (text) => {
    expect(refusalsOf(readText(text, 'yaml'))).toMatchObject([{ kind: 'NOT-READ' }]);
  });

  it('says every failure, and NOT-READ before what is unbuilt', () => {
    expect(refusalsOf(readText('[.inf, .nan]', 'yaml'))).toHaveLength(2);
    expect(refusalsOf(readText('[.inf, {"a": 1, "a": 2}]', 'yaml'))).toMatchObject([
      { kind: 'NOT-READ' },
    ]);
  });
});
