/**
 * The choice family.
 *
 * A type cannot say "exactly one", so a choice of one and a choice of any are the same
 * union. A value that two branches of one take has the type, and the Zod schema refuses it.
 */

import { factory } from 'typescript';
import type { TypeNode } from 'typescript';

import { writeChoiceWith } from '../choice.js';
import type { Combined } from '../choice.js';
import { mapped } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import type { Scope } from './scope.js';

export function writeChoice(shape: Combined, at: ModelPlace, scope: Scope): Written<TypeNode> {
  return mapped(writeChoiceWith(shape, at, scope.write), ({ branches }) =>
    factory.createUnionTypeNode(branches),
  );
}
