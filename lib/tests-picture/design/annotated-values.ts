/**
 * A choice of stated values, each with words of its own.
 *
 * OpenAPI 3.2.1, "Annotated Enumerations": a `oneOf` or `anyOf` "where each subschema in the
 * keyword's array consists of a `const` keyword and annotations such as `title` or
 * `description`" may be recognised "as an enumerated type with additional information". The
 * model holds it as the choice it is, so that nothing is held twice. This reads it as a list.
 */

import { isDeepStrictEqual } from 'node:util';

import type { Constant, Shape } from './model.js';
import { nothingElse } from './nothing-else.js';
import type { Said } from './types/shape.js';

interface Annotated {
  readonly value: Constant;
  readonly said: Said;
}

function annotated(branch: Shape): Annotated | undefined {
  const { said, of } = branch.kind === 'said' ? branch : { said: {}, of: branch };
  if (of.kind !== 'values') {
    return undefined;
  }
  const [value, ...others] = of.values;
  return others.length === 0 ? { value, said } : undefined;
}

/**
 * The values a choice is of, each with what is said of it, in order: those and no other are
 * accepted. Nothing where it is no such choice, or where one value is there twice, which
 * exactly one branch can not accept and which would have two sets of words.
 */
export function annotatedValues(shape: Shape): readonly Annotated[] | undefined {
  if (shape.kind === 'said') {
    return annotatedValues(shape.of);
  }
  if (shape.kind !== 'one' && shape.kind !== 'some') {
    return undefined;
  }
  const { kind: _kind, of, ...left } = shape;
  nothingElse(left);
  const found: Annotated[] = [];
  for (const branch of of) {
    const one = annotated(branch);
    if (one === undefined || found.some(({ value }) => isDeepStrictEqual(value, one.value))) {
      return undefined;
    }
    found.push(one);
  }
  return found;
}
