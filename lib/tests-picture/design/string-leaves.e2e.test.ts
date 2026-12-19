/**
 * Every string the prototype's types can hold, listed once with why it is a string.
 *
 * The check reads every file of types through the compiler, so a string added to the model
 * without a reason fails, and so does a reason for a string that is gone, or one given
 * twice. The reasons are under `string-reasons/`, one file for each concept. It reads
 * source files of the repository, so it is an end-to-end test.
 */

import { describe, it, expect } from 'vitest';

import { stringLeaves } from './string-leaves.js';
import * as joined from './string-reasons/all.js';
import { CLASSES } from './string-reasons/reason.js';
import type { Reasons } from './string-reasons/reason.js';

const ALL: readonly Reasons[] = Object.values(joined);

function inOrder(left: string, right: string): number {
  return left.localeCompare(right, 'en');
}

describe('the strings of the prototype', () => {
  it('are each listed once with a reason, and no entry is for a string that is gone', () => {
    const listed = ALL.flatMap(({ leaves }) => Object.keys(leaves));

    expect(listed.sort(inOrder)).toEqual(stringLeaves());
  });

  it('kept as text in a grammar a specification defines are each asked for by name', () => {
    const kept = ALL.flatMap(({ leaves }) =>
      Object.entries(leaves)
        .filter(([, reason]) => reason.why === 'grammar')
        .map(([name]) => name),
    );
    const asked = ALL.flatMap(({ asks }) => asks);

    expect(kept.length).toBeGreaterThan(0);
    expect([...asked].sort(inOrder)).toEqual(kept.sort(inOrder));
  });

  it('kept as text are each of a class the owner chose, or asked for by themselves', () => {
    const kept = ALL.flatMap(({ leaves }) =>
      Object.entries(leaves).flatMap(([name, reason]) =>
        reason.why === 'grammar' ? [{ name, ...reason }] : [],
      ),
    );
    const outside = kept.filter((one) => one.is === 'none of the four');

    expect(new Set(kept.map((one) => one.is))).toEqual(new Set([...CLASSES, 'none of the four']));
    expect(outside.map(({ name }) => name).sort(inOrder)).toEqual([
      'Api.licence.held.spdx',
      'Boundaries.record.version',
      'Fault[template of another path].template',
      'Fault[template of another server].template',
      'RootPath.template',
      'Server.template',
    ]);
    expect(outside.filter(({ doubt }) => doubt === undefined)).toEqual([]);
  });
});
