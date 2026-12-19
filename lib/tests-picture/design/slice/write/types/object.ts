/**
 * The object family.
 *
 * A closed object is written as its keys and no more. TypeScript refuses an unknown key
 * only where an object is written in place, so the Zod schema is what closes it in full.
 */

import { factory } from 'typescript';
import type { TypeElement, TypeNode } from 'typescript';

import type { Field, ObjectPart } from '../../../model.js';
import { property } from '../../tree.js';
import { allOf, mapped, notYetBuilt, refuseOthers, within } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import type { Scope } from './scope.js';

function writeField(
  name: string,
  { presence, shape }: Field,
  at: ModelPlace,
  scope: Scope,
): Written<TypeElement> {
  return mapped(scope.write(shape, within(at, { step: 'field', name })), (type) =>
    property(name, type, presence),
  );
}

/** A refusal of every policy for unknown keys but the one that closes the object. */
function refuseOpen(rest: ObjectPart['rest'], at: ModelPlace): Written<never>[] {
  if (typeof rest === 'object') {
    return rest.kind === 'none' ? [] : [notYetBuilt(at, 'unknown keys', rest.kind)];
  }
  return [notYetBuilt(at, 'unknown keys', rest)];
}

/** `{}` is the type of every value but null, so an object with no keys is not yet written. */
function refuseEmpty(fields: ReadonlyMap<string, Field>, at: ModelPlace): Written<never>[] {
  return fields.size === 0 ? [notYetBuilt(at, 'objects', 'no keys are named')] : [];
}

export function writeObject(
  part: 'any' | ObjectPart,
  at: ModelPlace,
  scope: Scope,
): Written<TypeNode> {
  if (part === 'any') {
    return notYetBuilt(at, 'objects', 'nothing is said of the keys');
  }
  const { fields = new Map<string, Field>(), rest, ...others } = part;
  const written = allOf([
    ...[...fields].map(([name, field]) => writeField(name, field, at, scope)),
    ...refuseEmpty(fields, at),
    ...refuseOpen(rest, at),
    ...refuseOthers(at, 'objects', others),
  ]);
  return mapped(written, (members) => factory.createTypeLiteralNode(members));
}
