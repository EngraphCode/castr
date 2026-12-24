/**
 * What a source says about a shape without changing what it accepts.
 */

import type { JsonValue } from '../../../../refusals/judge.js';
import type { Constant, Shape } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { allOf, joined, mapped, refuseOthers, within } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import { writeExact } from './scalar.js';
import type { JsonSchema, Scope } from './scope.js';

type DataPath = readonly (string | number)[];

function writeConstant(constant: Constant, at: ModelPlace, path: DataPath): Written<JsonValue> {
  switch (constant.kind) {
    case 'null': {
      const { kind: _kind, ...left } = constant;
      nothingElse(left);
      return { ok: true, value: null };
    }
    case 'boolean':
    case 'string': {
      const { kind: _kind, value, ...left } = constant;
      nothingElse(left);
      return { ok: true, value };
    }
    case 'number': {
      const { kind: _kind, value, ...left } = constant;
      nothingElse(left);
      return writeExact(value, within(at, { step: 'data', path }));
    }
    case 'array': {
      const { kind: _kind, items, ...left } = constant;
      nothingElse(left);
      return mapped(
        allOf(items.map((item, index) => writeConstant(item, at, [...path, index]))),
        (written) => [...written],
      );
    }
    case 'object': {
      const { kind: _kind, members, ...left } = constant;
      nothingElse(left);
      return mapped(
        allOf(
          [...members].map(([key, member]) =>
            mapped(writeConstant(member, at, [...path, key]), (value) => [key, value] as const),
          ),
        ),
        (entries) => Object.fromEntries(entries),
      );
    }
  }
}

/** A schema with what is said of it. One `example` is a list of one. */
export function writeSaid(
  shape: Extract<Shape, { readonly kind: 'said' }>,
  at: ModelPlace,
  scope: Scope,
): Written<JsonSchema> {
  const { kind: _kind, said, of, ...beside } = shape;
  nothingElse(beside);
  const { title, description, default: otherwise, examples, note, ...others } = said;
  const {
    asXml,
    deprecated,
    extensions,
    direction,
    format,
    more,
    discriminator,
    content,
    entryNames,
    frozen,
    ...left
  } = others;
  const stated: readonly (readonly [string, Constant | undefined])[] = [
    ['$comment', note === undefined ? undefined : { kind: 'string', value: note }],
    ['title', title === undefined ? undefined : { kind: 'string', value: title }],
    ['description', description === undefined ? undefined : { kind: 'string', value: description }],
    ['default', otherwise],
    ['examples', examples === undefined ? undefined : { kind: 'array', items: examples }],
  ];
  const written = stated.flatMap(([name, value]) =>
    value === undefined
      ? []
      : [mapped(writeConstant(value, at, [name]), (json) => [name, json] as const)],
  );
  const annotations = joined(
    allOf(written),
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
          discriminator,
          content,
          entryNames,
          frozen,
        },
        left,
      ),
    ),
    (entries) => Object.fromEntries(entries),
  );
  return joined(annotations, scope.write(of, at), (words, schema) => ({ ...words, ...schema }));
}
