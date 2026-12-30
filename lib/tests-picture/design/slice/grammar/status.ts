/**
 * The grammar of the key a response stands under, and its reverse: a status, a class of
 * them such as `4XX`, or `default`. The keys are few enough to list, and one list serves
 * both ways, so what is printed is what is read.
 */

import type { Status, StatusCode } from '../../model.js';
import { nothingElse } from '../../nothing-else.js';

const FIRST_CODE = 100;
const LAST_CODE = 599;
const CODES = Array.from({ length: 500 }, (_, index) => index + FIRST_CODE).filter(isCode);
const CLASSES = { 1: '1XX', 2: '2XX', 3: '3XX', 4: '4XX', 5: '5XX' } as const;
const HUNDREDS = [1, 2, 3, 4, 5] as const;
const REST = 'default';

const STATUSES: ReadonlyMap<string, Status> = new Map<string, Status>([
  ...CODES.map((code) => [String(code), { status: 'code', code }] as const),
  ...HUNDREDS.map((hundreds) => [CLASSES[hundreds], { status: 'class', hundreds }] as const),
  [REST, { status: 'rest' }],
]);

/** Whether a number is a status a description can speak of. */
export function isCode(value: number): value is StatusCode {
  return Number.isInteger(value) && value >= FIRST_CODE && value <= LAST_CODE;
}

/** The status a key says, or nothing where it is no such key. */
export function readStatus(key: string): Status | undefined {
  return STATUSES.get(key);
}

/** The key of a status. */
export function printStatus(on: Status): string {
  switch (on.status) {
    case 'code': {
      const { status: _status, code, ...left } = on;
      nothingElse(left);
      return String(code);
    }
    case 'class': {
      const { status: _status, hundreds, ...left } = on;
      nothingElse(left);
      return CLASSES[hundreds];
    }
    case 'rest': {
      const { status: _status, ...left } = on;
      nothingElse(left);
      return REST;
    }
  }
}
