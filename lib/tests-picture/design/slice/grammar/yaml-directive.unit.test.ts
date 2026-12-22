import { expect, it } from 'vitest';

import { yamlMajorBefore } from './yaml-directive.js';

it.each<[string, bigint | undefined]>([
  ['%YAML 2.0', 2n],
  ['%YAML 2.0\r\n', 2n],
  ['%YAML \t 01.2 # a comment', 1n],
  ['\ufeff%YAML 10.25\n', 10n],
  ['# one\n\n%TAG ! a\n%YAML 3.1\n', 3n],
  ['a: 1\n...\n%YAML 2.0\n', 2n],
  ['%YAML 2', undefined],
  ['%YAML 2.', undefined],
  ['%YAML2.0', undefined],
  ['%YAML 2.0x', undefined],
  ['%YAML 2.0 1', undefined],
  ['%YAML 2.0# a', undefined],
  ['%yaml 2.0', undefined],
  [' %YAML 2.0', undefined],
  ['a: 2.0', undefined],
  ['%YAML 1.2\n%YAML 2.0\n', undefined],
  ['a: "\n%YAML 2.0\n', undefined],
  ['', undefined],
])('what stands before the end of %j states this version of YAML: %s', (text, major) => {
  expect(yamlMajorBefore(text, text.length)).toBe(major);
});
