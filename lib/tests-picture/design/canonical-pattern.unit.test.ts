/**
 * A regular expression whose flags are written in two orders is one value, wherever it stands.
 */

import { describe, expect, it } from 'vitest';

import { NUMBER, object } from './build.js';
import { canonical } from './canonical.js';
import type { Pattern, Shape, StringPart } from './model.js';

type Flags = Pattern['flags'];

function expression(flags: Flags): Pattern {
  return { dialect: 'ecma-262', source: '^a', flags };
}

function text(part: StringPart): Shape {
  return { kind: 'by-kind', kinds: { string: part } };
}

const PLACES: readonly (readonly [string, (flags: Flags) => Shape])[] = [
  ['a string', (flags) => text({ patterns: [expression(flags)] })],
  ['keys', (flags) => object({ patterns: [{ pattern: expression(flags), shape: NUMBER }] })],
  [
    'keys of a shape',
    (flags) =>
      object({ patterns: [{ keys: text({ patterns: [expression(flags)] }), shape: NUMBER }] }),
  ],
  [
    'a format given its own',
    (flags) => text({ format: { name: 'email', whose: 'zod', pattern: expression(flags) } }),
  ],
  [
    'a host name',
    (flags) => text({ format: { name: 'url', whose: 'shared', hostname: expression(flags) } }),
  ],
  [
    'a protocol',
    (flags) => text({ format: { name: 'url', whose: 'shared', protocol: expression(flags) } }),
  ],
];

describe.each(PLACES)('the flags of an expression of %s', (_place, stating) => {
  it('have no order', () => {
    expect(canonical(stating(['u', 'i']))).toEqual(canonical(stating(['i', 'u'])));
  });

  it('are all kept', () => {
    expect(canonical(stating(['i']))).not.toEqual(canonical(stating(['i', 'u'])));
  });
});
