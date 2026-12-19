/**
 * What a source says about a shape without changing what it accepts, as Zod's metadata.
 */

import { factory } from 'typescript';
import type { Expression } from 'typescript';

import { toDouble } from '../../../exact.js';
import type { Constant, Shape } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { callMethod, numberNode, objectNode, valueNode } from '../../tree.js';
import { allOf, joined, mapped, refuseOthers, unexpressible, within } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import type { Scope } from './scope.js';

type DataPath = readonly (string | number)[];
type Entry = readonly [string, Expression];

function writeConstant(constant: Constant, at: ModelPlace, path: DataPath): Written<Expression> {
  switch (constant.kind) {
    case 'null': {
      const { kind: _kind, ...left } = constant;
      nothingElse(left);
      return { ok: true, value: valueNode(null) };
    }
    case 'boolean':
    case 'string': {
      const { kind: _kind, value, ...left } = constant;
      nothingElse(left);
      return { ok: true, value: valueNode(value) };
    }
    case 'number': {
      const { kind: _kind, value, ...left } = constant;
      nothingElse(left);
      const double = toDouble(value);
      return double.ok
        ? { ok: true, value: numberNode(double.value) }
        : unexpressible(within(at, { step: 'data', path }), 'numbers', 'no double is this number');
    }
    case 'array': {
      const { kind: _kind, items, ...left } = constant;
      nothingElse(left);
      return mapped(
        allOf(items.map((item, index) => writeConstant(item, at, [...path, index]))),
        (written) => factory.createArrayLiteralExpression(written),
      );
    }
    case 'object': {
      const { kind: _kind, members, ...left } = constant;
      nothingElse(left);
      return mapped(
        allOf(
          [...members].map(([key, member]) =>
            mapped(writeConstant(member, at, [...path, key]), (value): Entry => [key, value]),
          ),
        ),
        objectNode,
      );
    }
  }
}

/** A schema with what is said of it, under the names JSON Schema gives those things. */
export function writeSaid(
  shape: Extract<Shape, { readonly kind: 'said' }>,
  at: ModelPlace,
  scope: Scope,
): Written<Expression> {
  const { kind: _kind, said, of, ...beside } = shape;
  nothingElse(beside);
  const { title, description, default: otherwise, examples, ...others } = said;
  const { asXml, deprecated, extensions, direction, format, ...further } = others;
  const { more, note, discriminator, content, entryNames, frozen, ...left } = further;
  const stated = new Map<string, Constant>();
  if (title !== undefined) {
    stated.set('title', { kind: 'string', value: title });
  }
  if (description !== undefined) {
    stated.set('description', { kind: 'string', value: description });
  }
  if (otherwise !== undefined) {
    stated.set('default', otherwise);
  }
  if (examples !== undefined) {
    stated.set('examples', { kind: 'array', items: examples });
  }
  const metadata = joined(
    writeConstant({ kind: 'object', members: stated }, at, []),
    allOf(
      refuseOthers(
        at,
        'annotations',
        {
          asXml,
          deprecated,
          extensions,
          direction,
          format,
          more,
          note,
          discriminator,
          content,
          entryNames,
          frozen,
        },
        left,
      ),
    ),
    (value) => value,
  );
  return joined(scope.write(of, at), metadata, (schema, value) =>
    callMethod(schema, 'meta', [value]),
  );
}
