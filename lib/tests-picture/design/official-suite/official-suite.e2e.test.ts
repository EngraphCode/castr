/**
 * The model gives the answers of JSON Schema's official tests for Draft 2020-12, but for those
 * `not-passing.ts` names, each with why.
 */

import { describe, expect, it } from 'vitest';

import { canonical } from '../canonical.js';

import { NOT_PASSING } from './not-passing.js';
import { answersIn, passes, suiteFiles } from './suite.js';
import type { TestName } from './suite.js';

const ANSWERED = suiteFiles().flatMap((file) => answersIn(file, canonical));

function nameOf({ file, of, test }: TestName): string {
  return JSON.stringify([file, of, test]);
}

const LISTED = NOT_PASSING.flatMap(({ file, of, why, tests }) =>
  tests.map((test) => ({ name: nameOf({ file, of, test }), why })),
);

describe("JSON Schema's official tests", () => {
  it('are all asked, each under a name of its own', () => {
    expect(ANSWERED).toHaveLength(2364);
    expect(new Set(ANSWERED.map(nameOf)).size).toBe(2364);
  });

  it('pass, but for those listed', () => {
    const listed = new Set(LISTED.map(({ name }) => name));
    const failing = ANSWERED.filter((one) => !passes(one));

    expect(failing.filter((one) => !listed.has(nameOf(one)))).toEqual([]);
  });

  it('fail where they are listed, each listed once', () => {
    const failing = new Set(ANSWERED.filter((one) => !passes(one)).map(nameOf));

    expect(LISTED.filter(({ name }) => !failing.has(name))).toEqual([]);
    expect(LISTED).toHaveLength(failing.size);
  });

  it('have no answer where no judge decides a format, and nowhere else', () => {
    const unanswered = ANSWERED.filter(({ answer }) => typeof answer !== 'boolean');

    expect(new Set(unanswered.map(nameOf))).toEqual(
      new Set(
        LISTED.filter(({ why }) => why === 'a format no judge decides').map(({ name }) => name),
      ),
    );
  });
});
