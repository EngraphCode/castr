/**
 * A printed reference, held to its reader, to the two standards, and to Ajv.
 */

import { readFileSync } from 'node:fs';

import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';

import { nodeAt, readPointer, targetOf } from '../read/pointer.js';
import { readText } from '../read/source.js';
import type { SourceNode, Steps, TextNode } from '../read/source.js';

import { printReference } from './reference.js';

/** Each name, and the last step of its reference: RFC 6901, section 6, gives most of them. */
const NAMES: readonly (readonly [string, string])[] = [
  ['', ''],
  ['a/b', 'a~1b'],
  ['m~n', 'm~0n'],
  ['~1', '~01'],
  ['c%d', 'c%25d'],
  ['%7E1', '%257E1'],
  ['e^f', 'e%5Ef'],
  ['g|h', 'g%7Ch'],
  ['i\\j', 'i%5Cj'],
  ['k"l', 'k%22l'],
  [' ', '%20'],
  ['a#b', 'a%23b'],
  ['List<[A]>', 'List%3C%5BA%5D%3E'],
  ['é', '%C3%A9'],
  ['😀', '%F0%9F%98%80'],
  ["-._!$&'()*+,;=:@?", "-._!$&'()*+,;=:@?"],
];

/** The steps of a reference: its fragment's escapes are RFC 3986's, and then it is a pointer. */
function stepsOf(reference: string): Steps {
  const { hash } = new URL(reference, 'https://a.example/');
  const steps = readPointer(decodeURIComponent(hash.slice(1)));
  if (!steps.ok) {
    throw new Error(steps.error.why);
  }
  return steps.value;
}

describe('a printed reference', () => {
  it.each(NAMES)('to %j escapes what the standards say, and nothing else', (name, step) => {
    expect(printReference(['$defs', name])).toBe(`#/$defs/${step}`);
    expect(printReference(['components', 'schemas', name])).toBe(`#/components/schemas/${step}`);
  });

  it.each(NAMES)('to %j reads as the steps it was printed from', (name) => {
    for (const steps of [
      ['$defs', name],
      ['components', 'schemas', name],
    ] as const) {
      expect(stepsOf(printReference(steps) ?? '')).toEqual(steps);
    }
  });

  it.each(NAMES)('to %j is what Ajv finds that schema by', (name) => {
    const ajv = new Ajv2020({ strict: false });
    const held = { [name]: { const: 'found' } };
    for (const schema of [
      { $ref: printReference(['$defs', name]), $defs: held },
      { $ref: printReference(['components', 'schemas', name]), components: { schemas: held } },
    ]) {
      const validate = ajv.compile(schema);
      expect([validate('found'), validate('lost')]).toEqual([true, false]);
    }
  });

  it.each(['\ud800', 'a\udc00b'])('is not made of half a character, as in %j', (name) => {
    expect(printReference(['$defs', name])).toBeUndefined();
  });
});

function insideOf(node: SourceNode): readonly SourceNode[] {
  if (node.kind === 'object') {
    return [...node.members.values()];
  }
  return node.kind === 'array' ? node.items : [];
}

function referencesIn(node: SourceNode): readonly TextNode[] {
  const own = nodeAt(node, ['$ref']);
  return [...(own?.kind === 'string' ? [own] : []), ...insideOf(node).flatMap(referencesIn)];
}

it('every reference of Oak’s document, read and printed, is the text it was', () => {
  const file = '../../../../tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json';
  const document = readText(readFileSync(new URL(file, import.meta.url), 'utf8'), 'json');
  if (!document.ok) {
    throw new Error('the document was not read');
  }
  const references = referencesIn(document.value);
  const printed = references.map((reference) => {
    const target = targetOf(document.value, reference);
    const [first, second, name = ''] = target.ok ? target.value.place.steps : [];
    expect([first, second]).toEqual(['components', 'schemas']);
    return printReference(['components', 'schemas', name]);
  });

  expect(references).toHaveLength(93);
  expect(printed).toEqual(references.map(({ value }) => value));
});
