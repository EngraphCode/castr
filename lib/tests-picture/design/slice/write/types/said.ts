/**
 * What a source says about a shape. A type holds no annotation, so what changes nothing
 * about the type is listed here as having no effect on it, and the rest is refused.
 */

import type { TypeNode } from 'typescript';

import type { Shape } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { allOf, notYetBuilt } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import type { Scope } from './scope.js';

type Commented = Extract<Shape, { readonly kind: 'said' }>;
type Said = Commented['said'];

/** Typed over everything that can be said, so that an addition to the model is decided here. */
const EFFECTS: { readonly [K in keyof Said]-?: 'no effect on a type' | 'not yet built' } = {
  asXml: 'no effect on a type',
  title: 'no effect on a type',
  description: 'no effect on a type',
  default: 'no effect on a type',
  examples: 'no effect on a type',
  format: 'no effect on a type',
  deprecated: 'no effect on a type',
  extensions: 'no effect on a type',
  direction: 'not yet built',
  more: 'no effect on a type',
  note: 'no effect on a type',
  discriminator: 'no effect on a type',
  // The type is of the string itself, which is never decoded.
  content: 'no effect on a type',
  entryNames: 'no effect on a type',
  frozen: 'not yet built',
};

function refusedOf(said: Said, at: ModelPlace): Written<never>[] {
  const refused: Written<never>[] = [];
  let field: keyof Said;
  for (field in EFFECTS) {
    if (said[field] !== undefined && EFFECTS[field] === 'not yet built') {
      refused.push(notYetBuilt(at, 'annotations', field));
    }
  }
  return refused;
}

export function writeSaid(shape: Commented, at: ModelPlace, scope: Scope): Written<TypeNode> {
  const { kind: _kind, said, of, ...left } = shape;
  nothingElse(left);
  const type = scope.write(of, at);
  const written = allOf([type, ...refusedOf(said, at)]);
  return written.ok ? type : written;
}
