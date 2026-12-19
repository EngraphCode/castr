/**
 * The scalar family: strings, numbers, booleans, null, and the values a schema lists.
 */

import { factory } from 'typescript';
import type { Expression } from 'typescript';

import type { ByKind, Constant } from '../../../model.js';
import { stringNode } from '../../tree.js';
import { allOf, mapped, notYetBuilt, refuseOthers } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import { zod } from './scope.js';

type Part<K extends keyof ByKind> = NonNullable<ByKind[K]>;

export function writeString(part: Part<'string'>, at: ModelPlace): Written<Expression> {
  const others = part === 'any' ? [] : refuseOthers(at, 'strings', part);
  return mapped(allOf(others), () => zod('string'));
}

export function writeNumber(_part: Part<'number'>, at: ModelPlace): Written<Expression> {
  return notYetBuilt(at, 'numbers', 'a number');
}

export function writeBoolean(_part: Part<'boolean'>, at: ModelPlace): Written<Expression> {
  return notYetBuilt(at, 'booleans', 'a boolean');
}

export function writeNull(_part: Part<'null'>, at: ModelPlace): Written<Expression> {
  return notYetBuilt(at, 'null', 'a null');
}

export function writeValues(values: readonly Constant[], at: ModelPlace): Written<Expression> {
  if (values.length < 2) {
    return notYetBuilt(at, 'listed values', 'fewer than two values');
  }
  const texts = values.map((value): Written<Expression> =>
    value.kind === 'string'
      ? { ok: true, value: stringNode(value.value) }
      : notYetBuilt(at, 'listed values', value.kind),
  );
  return mapped(allOf(texts), (nodes) => zod('enum', factory.createArrayLiteralExpression(nodes)));
}
