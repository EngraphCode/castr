/**
 * The object family.
 */

import type { Expression } from 'typescript';

import type { Field, ObjectPart } from '../../../model.js';
import { callMethod, objectNode } from '../../tree.js';
import { allOf, mapped, notYetBuilt, refuseOthers, unexpressible, within } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import { zod } from './scope.js';
import type { Scope } from './scope.js';

type Entry = readonly [string, Expression];

/**
 * Zod reads a key with `value[key]`, which finds what every object inherits. It skips
 * `__proto__`, and takes an absent `constructor` or `toString` to be present.
 */
function misread(name: string, { presence }: Field): boolean {
  return name === '__proto__' || (presence === 'optional' && name in Object.prototype);
}

function writeField(name: string, field: Field, at: ModelPlace, scope: Scope): Written<Entry> {
  const place = within(at, { step: 'field', name });
  if (misread(name, field)) {
    return unexpressible(place, 'objects', 'Zod misreads a key that every object inherits');
  }
  return mapped(scope.write(field.shape, place), (schema) => [
    name,
    field.presence === 'optional' ? callMethod(schema, 'exactOptional', []) : schema,
  ]);
}

/** A refusal of every policy for unknown keys but the one that closes the object. */
function refuseOpen(rest: ObjectPart['rest'], at: ModelPlace): Written<never>[] {
  if (typeof rest === 'object') {
    return rest.kind === 'none' ? [] : [notYetBuilt(at, 'unknown keys', rest.kind)];
  }
  return [notYetBuilt(at, 'unknown keys', rest)];
}

export function writeObject(
  part: 'any' | ObjectPart,
  at: ModelPlace,
  scope: Scope,
): Written<Expression> {
  if (part === 'any') {
    return notYetBuilt(at, 'objects', 'nothing is said of the keys');
  }
  const { fields = new Map<string, Field>(), rest, ...others } = part;
  const written = allOf([
    ...[...fields].map(([name, field]) => writeField(name, field, at, scope)),
    ...refuseOpen(rest, at),
    ...refuseOthers(at, 'objects', others),
  ]);
  return mapped(written, (entries) => zod('strictObject', objectNode(entries)));
}
