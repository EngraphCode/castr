/**
 * What every family of the Zod writer is given, and the one way it calls Zod.
 */

import type { Expression, Identifier } from 'typescript';

import type { DefinitionId, Shape } from '../../../model.js';
import type { Look } from '../../look.js';
import { callMethod, identifier } from '../../tree.js';
import type { ModelPlace, Written } from '../refusal.js';

export interface Scope {
  /** Writes a shape inside the one being written. */
  readonly write: (shape: Shape, at: ModelPlace) => Written<Expression>;
  /** Finds the shape a reference is to, where what it takes decides how it is written. */
  readonly look: Look;
  /** The constant that holds a definition's schema, declared before whatever asks for it. */
  readonly refer: (to: DefinitionId, at: ModelPlace) => Written<Identifier>;
}

/** The name the printed module imports Zod by. */
export const ZOD = identifier('z');

export function zod(builder: string, ...args: readonly Expression[]): Expression {
  return callMethod(ZOD, builder, args);
}
