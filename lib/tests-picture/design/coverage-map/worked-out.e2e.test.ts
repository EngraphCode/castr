/** What a report works out from the model, held to the elements of the prototype. */

import { describe, expect, expectTypeOf, it } from 'vitest';

import { elements } from '../elements.js';
import type { Unsettled } from '../types/unsettled.js';

import { WORKED_OUT } from './worked-out.js';

describe('what OpenAPI does not settle and the model shows', () => {
  it('is worked out only from elements the prototype has', () => {
    const known = elements();
    const named = Object.values(WORKED_OUT).flatMap(({ from }) => from);

    expect(named.filter((element) => !known.has(element))).toEqual([]);
  });

  it('is not recorded as well', () => {
    expectTypeOf<Extract<keyof typeof WORKED_OUT, Unsettled['construct']>>().toEqualTypeOf<never>();
  });

  it('has these left for a report to build', () => {
    expect(
      Object.entries(WORKED_OUT)
        .filter(([, { by }]) => by === 'not yet built')
        .map(([construct]) => construct),
    ).toEqual([
      'a cookie as a header',
      'a style with no form for the kind of value',
      'two transfer encodings that disagree',
      'a key that chooses in a form not described',
      'a key that chooses and may be absent',
      'an example in a form not stated',
      'a parameter that a link does not tell apart',
      'text that several types read',
      'a style for a value within a value',
      'two texts side by side in XML',
      'a null in XML',
    ]);
  });
});
