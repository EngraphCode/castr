/**
 * The choice family.
 */

import { factory } from 'typescript';
import type { Expression } from 'typescript';

import { writeChoiceWith } from '../choice.js';
import type { Combined } from '../choice.js';
import { mapped } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import { zod } from './scope.js';
import type { Scope } from './scope.js';

/** `z.union` takes a value that several branches take; `z.xor` refuses it. */
const BUILDERS = { some: 'union', one: 'xor' } as const;

export function writeChoice(shape: Combined, at: ModelPlace, scope: Scope): Written<Expression> {
  return mapped(writeChoiceWith(shape, at, scope.write), ({ kind, branches }) =>
    zod(BUILDERS[kind], factory.createArrayLiteralExpression(branches)),
  );
}
