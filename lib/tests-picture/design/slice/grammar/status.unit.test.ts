import { expect, it } from 'vitest';

import type { Status } from '../../model.js';

import { isCode, printStatus, readStatus } from './status.js';

it.each<[string, Status]>([
  ['100', { status: 'code', code: 100 }],
  ['599', { status: 'code', code: 599 }],
  ['1XX', { status: 'class', hundreds: 1 }],
  ['5XX', { status: 'class', hundreds: 5 }],
  ['default', { status: 'rest' }],
])('the key %s is one status, which prints as it', (key, status) => {
  expect(readStatus(key)).toEqual(status);
  expect(printStatus(status)).toBe(key);
});

it.each(['', '99', '600', '0200', '2xx', '6XX', 'DEFAULT', '200 ', '2e2', 'toString'])(
  'the key %j is none',
  (key) => {
    expect(readStatus(key)).toBeUndefined();
  },
);

it('every status that can be read prints as a key of its own', () => {
  const codes = Array.from({ length: 500 }, (_, index) => index + 100).filter(isCode);
  expect(codes).toHaveLength(500);
  const printed = codes.map((code) => printStatus({ status: 'code', code }));

  expect(printed.map(readStatus)).toEqual(codes.map((code) => ({ status: 'code', code })));
});

it.each([-2.5, 0, 99, 200.5, 600, Number.NaN])('the number %d is no status', (code) => {
  expect(isCode(code)).toBe(false);
});
