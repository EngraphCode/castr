/**
 * The scalar family: strings, numbers, booleans, null, and the values a schema lists.
 */

import { factory } from 'typescript';
import type { Expression } from 'typescript';

import { toDouble } from '../../../exact.js';
import type { Bound, ByKind, Constant, NumberPart, StringPart } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { callMethod, numberNode, stringNode } from '../../tree.js';
import { allOf, joined, mapped, notYetBuilt, refuseOthers, unexpressible } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import { zod } from './scope.js';

type Part<K extends keyof ByKind> = NonNullable<ByKind[K]>;

/**
 * `uri` is RFC 3986 and `z.url()` is the WHATWG URL Standard. They decide some texts
 * differently, in both directions: a declared limit (SPEC-P-8). `z.url()` also gives back
 * the text without the spaces around it, which RFC 3986 refuses in the first place.
 */
function writeFormat(format: StringPart['format'], at: ModelPlace): Written<Expression> {
  if (format === undefined) {
    return { ok: true, value: zod('string') };
  }
  if (format.name !== 'uri') {
    return notYetBuilt(at, 'formats', format.name);
  }
  const { name: _name, whose: _whose, ...left } = format;
  nothingElse(left);
  return { ok: true, value: zod('url') };
}

export function writeString(part: Part<'string'>, at: ModelPlace): Written<Expression> {
  const { format, length, patterns, ...left }: StringPart = part === 'any' ? {} : part;
  return joined(
    writeFormat(format, at),
    allOf(refuseOthers(at, 'strings', { length, patterns }, left)),
    (schema) => schema,
  );
}

function writeMost({ value, exclusive, ...left }: Bound, at: ModelPlace): Written<Expression> {
  nothingElse(left);
  if (exclusive) {
    return notYetBuilt(at, 'numbers', 'an exclusive bound');
  }
  const double = toDouble(value);
  return double.ok
    ? { ok: true, value: numberNode(double.value) }
    : unexpressible(at, 'numbers', 'no double is this bound');
}

export function writeNumber(part: Part<'number'>, at: ModelPlace): Written<Expression> {
  const { most, whole, least, multipleOf, nearMultipleOf, format, ...left }: NumberPart =
    part === 'any' ? {} : part;
  const others = { whole, least, multipleOf, nearMultipleOf, format };
  const bound = allOf(most === undefined ? [] : [writeMost(most, at)]);
  return joined(bound, allOf(refuseOthers(at, 'numbers', others, left)), (args) =>
    args.length === 0 ? zod('number') : callMethod(zod('number'), 'lte', args),
  );
}

/** Nothing can be said of a boolean or of null yet. What the model comes to say is refused. */
export function writeBoolean(part: Part<'boolean'>, at: ModelPlace): Written<Expression> {
  const others = part === 'any' ? [] : refuseOthers(at, 'booleans', {}, part);
  return mapped(allOf(others), () => zod('boolean'));
}

export function writeNull(part: Part<'null'>, at: ModelPlace): Written<Expression> {
  const others = part === 'any' ? [] : refuseOthers(at, 'null', {}, part);
  return mapped(allOf(others), () => zod('null'));
}

export function writeValues(values: readonly Constant[], at: ModelPlace): Written<Expression> {
  const texts = values.map((value): Written<Expression> => {
    if (value.kind !== 'string') {
      return notYetBuilt(at, 'listed values', value.kind);
    }
    const { kind: _kind, value: text, ...left } = value;
    nothingElse(left);
    return { ok: true, value: stringNode(text) };
  });
  return mapped(allOf(texts), (nodes) =>
    nodes.length === 1
      ? zod('literal', ...nodes)
      : zod('enum', factory.createArrayLiteralExpression(nodes)),
  );
}
