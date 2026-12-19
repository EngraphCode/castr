/**
 * The choice family: shapes made of other shapes.
 */

import type { TypeNode } from 'typescript';

import type { Shape } from '../../../model.js';
import { notYetBuilt } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

type Choice = Extract<Shape, { readonly kind: 'all' | 'some' | 'one' | 'first' | 'not' | 'when' }>;

export function writeChoice({ kind }: Choice, at: ModelPlace): Written<TypeNode> {
  return notYetBuilt(at, 'choices', kind);
}
