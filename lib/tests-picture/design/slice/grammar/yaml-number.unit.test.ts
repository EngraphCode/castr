import { floatCoreTag, intCoreTag, NOT_RESOLVED } from 'js-yaml';
import { expect, it } from 'vitest';

import { isYamlNumber } from './yaml-number.js';

const NUMBERS = ['0', '-0', '+12', '01', '1.', '.5', '-.5e3', '1.5E-7', '1e+3', '0o17', '0x1Fa'];
const OTHERS = ['', '.', '-', '+.', 'e3', '1e', '1e+', '1.2.3', '0o8', '0xg', '0b1', '-0x1', '1_0'];

it.each(NUMBERS)('%j is a number, and the parser of YAML reads it as one', (text) => {
  const read = [
    intCoreTag.resolve(text, false, intCoreTag.tagName),
    floatCoreTag.resolve(text, false, floatCoreTag.tagName),
  ];

  expect(isYamlNumber(text)).toBe(true);
  expect(read.some((value) => value !== NOT_RESOLVED)).toBe(true);
});

it.each([...OTHERS, 'Infinity', '-Infinity', '.inf', '.nan', 'word', ' 1'])(
  '%j is none',
  (text) => {
    expect(isYamlNumber(text)).toBe(false);
  },
);

it.each(['1e999', '-1e999', '+.5e999', '1.e999', '01e999'])(
  '%j is one, though it is too great for a double',
  (text) => {
    expect(isYamlNumber(text)).toBe(true);
  },
);
