import { describe, expect, it } from 'vitest';

import { Answers } from './certain.js';
import type { Question } from './certain.js';

/** Questions by name, each yes where every one of some list of those it names is. */
function asking(
  rests: Readonly<Record<string, readonly (readonly string[])[]>>,
): (name: string) => boolean {
  const questions = new Map<string, Question>();
  for (const [name, lists] of Object.entries(rests)) {
    questions.set(name, {
      decide: (isYes) =>
        lists.some((list) =>
          list.every((other) => {
            const question = questions.get(other);
            return question !== undefined && isYes(question);
          }),
        ),
    });
  }
  const answers = new Answers();
  return (name) => {
    const question = questions.get(name);
    return question !== undefined && answers.isYes(question);
  };
}

describe('questions that rest on each other', () => {
  it('are no where nothing but each other says yes', () => {
    const isYes = asking({ a: [['b']], b: [['a']], self: [['self']] });

    expect(['a', 'b', 'self'].map(isYes)).toEqual([false, false, false]);
  });

  it('keep no answer that held only on the way round', () => {
    // Asked from `a`, `b` first meets `a` unanswered; `a` is then yes by another way.
    const isYes = asking({ a: [['b'], ['c']], b: [['a']], c: [[]] });

    expect(['a', 'b', 'c'].map(isYes)).toEqual([true, true, true]);
  });

  it('are answered alike whichever is asked first', () => {
    const rests = { a: [['b', 'c']], b: [['c'], ['d']], c: [['a'], ['d']], d: [['e'], []], e: [] };

    for (const first of Object.keys(rests)) {
      const isYes = asking(rests);
      isYes(first);
      expect(Object.keys(rests).map(isYes)).toEqual([true, true, true, true, false]);
    }
  });
});
