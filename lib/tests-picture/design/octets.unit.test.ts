import { describe, expect, it } from 'vitest';

import { ANY, EVERY, NONE, STRING, all, at, model, named, ref } from './build.js';
import { range } from './build-boundary.js';
import { asStated } from './evaluate.js';
import type { Shape } from './model.js';
import { acceptsBytes, isOfBytes } from './octets.js';
import type { Definitions } from './root.js';

/** `maxLength: 4`, with no `type`. */
const SHORT: Shape = { kind: 'by-kind', kinds: { ...ANY, string: { length: { most: 4n } } } };
const SHORT_AT = at(named('Short'));
const LOOP_AT = at(named('Loop'));
const SHAPES: Definitions['shape'] = [
  { id: SHORT_AT, aliases: [], is: SHORT },
  { id: LOOP_AT, aliases: [], is: all(ref(LOOP_AT), SHORT) },
];

function bytes(shape: Shape, content: Uint8Array): string {
  return acceptsBytes(SHAPES, shape, BigInt(content.length));
}

describe('the length of one shape', () => {
  const text = 'ééé';

  it('counts the code points of a string, and the octets of the bytes it is sent as', () => {
    expect(asStated(model(SHORT), { present: true, value: text }).accepted).toBe(true);
    expect(bytes(SHORT, new TextEncoder().encode(text))).toBe('refused');
    expect(bytes(SHORT, new Uint8Array(4))).toBe('accepted');
  });

  it('is found through references and where every shape must hold', () => {
    const described = all(EVERY, { kind: 'said', said: { title: 'A picture' }, of: ref(SHORT_AT) });

    expect(bytes(described, new Uint8Array(4))).toBe('accepted');
    expect(bytes(described, new Uint8Array(5))).toBe('refused');
    expect(bytes(ref(LOOP_AT), new Uint8Array(4))).toBe('accepted');
    expect(bytes(ref(LOOP_AT), new Uint8Array(5))).toBe('refused');
  });
});

describe('whether bytes are accepted', () => {
  it('is said by a shape of every value and of none', () => {
    expect(bytes(EVERY, new Uint8Array(1))).toBe('accepted');
    expect(bytes(NONE, new Uint8Array(1))).toBe('refused');
  });

  it('is not said by a shape of strings, which bytes are not', () => {
    expect(bytes(STRING, new Uint8Array(1))).toBe('not said');
    expect(bytes(all(STRING, SHORT), new Uint8Array(5))).toBe('refused');
  });

  it('is not said where a reference leads nowhere', () => {
    expect(bytes(ref(at(named('Gone'))), new Uint8Array(1))).toBe('not said');
  });
});

it('content is bytes by its media type', () => {
  expect(isOfBytes(range('application', 'octet-stream'))).toBe(true);
  expect(isOfBytes(range('image', 'png'))).toBe(true);
  expect(isOfBytes(range('application', 'json'))).toBe(false);
});
