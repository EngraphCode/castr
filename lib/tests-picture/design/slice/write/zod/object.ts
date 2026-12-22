/**
 * The object family.
 */

import { isDeepStrictEqual } from 'node:util';

import type { Expression } from 'typescript';

import { STRING } from '../../../build.js';
import type { Field, ObjectPart, Shape } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import type { Look } from '../../look.js';
import { callMethod, objectNode } from '../../tree.js';
import {
  allOf,
  joined,
  mapped,
  notYetBuilt,
  refuseOthers,
  unexpressible,
  within,
} from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import { mayTakeFunction } from './functions.js';
import { zod } from './scope.js';
import type { Scope } from './scope.js';

type Entry = readonly [string, Expression];

/**
 * Zod reads a key with `value[key]`, which finds what every object inherits. It skips
 * `__proto__`, and takes an absent `constructor` or `toString` to be present, with a function
 * for its value. Where the key is required, that is refused as it should be by any shape that
 * takes no function.
 */
function misread(name: string, { presence, shape }: Field, look: Look): boolean {
  return (
    name === '__proto__' ||
    (name in Object.prototype && (presence === 'optional' || mayTakeFunction(shape, look)))
  );
}

function writeField(name: string, field: Field, at: ModelPlace, scope: Scope): Written<Entry> {
  const { presence, shape, ...left } = field;
  nothingElse(left);
  const place = within(at, { step: 'field', name });
  if (misread(name, field, scope.look)) {
    return unexpressible(place, 'objects', 'Zod misreads a key that every object inherits');
  }
  return mapped(scope.write(shape, place), (schema) => [
    name,
    presence === 'optional' ? callMethod(schema, 'exactOptional', []) : schema,
  ]);
}

/** The shape every key must satisfy, unless every key does, as each is a string (SPEC-G-5). */
function refusingNames(names: Shape | undefined): Shape | undefined {
  return names?.kind === 'every' || isDeepStrictEqual(names, STRING) ? undefined : names;
}

/**
 * The object that holds these fields, and what it makes of any other key. A key of its own
 * that is named `__proto__` is neither checked nor returned under `catchall` (SPEC-P-7).
 */
function writeRest(
  rest: ObjectPart['rest'],
  hasFields: boolean,
  at: ModelPlace,
  scope: Scope,
): Written<(closed: Expression) => Expression> {
  if (typeof rest !== 'object' || rest.kind === 'every') {
    return notYetBuilt(at, 'unknown keys', typeof rest === 'object' ? rest.kind : rest);
  }
  if (rest.kind === 'none') {
    return { ok: true, value: (closed) => closed };
  }
  if (hasFields) {
    return notYetBuilt(at, 'unknown keys', 'they have a shape, beside keys that are named');
  }
  return mapped(
    scope.write(rest, within(at, { step: 'rest' })),
    (schema) => (closed) => callMethod(closed, 'catchall', [schema]),
  );
}

export function writeObject(
  part: 'any' | ObjectPart,
  at: ModelPlace,
  scope: Scope,
): Written<Expression> {
  if (part === 'any') {
    return notYetBuilt(at, 'objects', 'nothing is said of the keys');
  }
  const {
    fields = new Map<string, Field>(),
    rest,
    names,
    patterns,
    required,
    count,
    ...left
  } = part;
  const others = { patterns, required, count, names: refusingNames(names) };
  const entries = allOf([
    ...[...fields].map(([name, field]) => writeField(name, field, at, scope)),
    ...refuseOthers(at, 'objects', others, left),
  ]);
  return joined(entries, writeRest(rest, fields.size > 0, at, scope), (written, withRest) =>
    withRest(zod('strictObject', objectNode(written))),
  );
}
