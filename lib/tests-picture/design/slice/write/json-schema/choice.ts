/**
 * The choice family: shapes made of other shapes.
 */

import type { Shape } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { accountsForKeys } from '../../branches.js';
import { allOf, mapped, notYetBuilt, within } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import type { JsonSchema, Scope } from './scope.js';

type Of<K extends Shape['kind']> = Extract<Shape, { readonly kind: K }>;

const KEYWORDS = { some: 'anyOf', one: 'oneOf' } as const;

export function writeChoice(
  { kind, of, ...left }: Of<'some' | 'one'>,
  at: ModelPlace,
  scope: Scope,
): Written<JsonSchema> {
  nothingElse(left);
  const branches = of.map((branch, index) =>
    scope.write(branch, within(at, { step: 'branch', index })),
  );
  return mapped(allOf(branches), (schemas) => ({ [KEYWORDS[kind]]: [...schemas] }));
}

/**
 * Shapes that must all accept, as the keywords of one schema: that is what a type beside
 * a choice is. Where one of them accounts for every key, an object among them that states
 * no policy needs none, and is written as it stands: `close.ts` leaves it so by this test.
 */
export function writeAll(shape: Of<'all'>, at: ModelPlace, scope: Scope): Written<JsonSchema> {
  const { kind: _kind, of, unknownKeys, ...left } = shape;
  nothingElse(left);
  if (unknownKeys !== undefined) {
    return notYetBuilt(at, 'choices', 'unknown keys taken together');
  }
  const write = accountsForKeys(shape, scope.look, false) ? scope.writeAccounted : scope.write;
  const written = allOf(of.map((one, index) => write(one, within(at, { step: 'branch', index }))));
  if (!written.ok) {
    return written;
  }
  const keywords = written.value.flatMap((schema) => Object.entries(schema));
  const schema = Object.fromEntries(keywords);
  if (Object.keys(schema).length < keywords.length) {
    return notYetBuilt(at, 'choices', 'shapes that state one keyword twice');
  }
  if ('unevaluatedProperties' in schema) {
    return notYetBuilt(at, 'choices', 'a closed shape among shapes that must all accept');
  }
  return { ok: true, value: schema };
}
