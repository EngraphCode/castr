/**
 * What a source says about a shape without changing what it accepts.
 */

import type { JsonValue } from '../../../../refusals/judge.js';
import type { Constant, Shape } from '../../../model.js';
import { allOf, joined, mapped, refuseOthers, within } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import { writeExact } from './scalar.js';
import type { JsonSchema, Scope } from './scope.js';

type DataPath = readonly (string | number)[];

function writeConstant(constant: Constant, at: ModelPlace, path: DataPath): Written<JsonValue> {
  switch (constant.kind) {
    case 'null':
      return { ok: true, value: null };
    case 'boolean':
    case 'string':
      return { ok: true, value: constant.value };
    case 'number':
      return writeExact(constant.value, within(at, { step: 'data', path }));
    case 'array':
      return mapped(
        allOf(constant.items.map((item, index) => writeConstant(item, at, [...path, index]))),
        (items) => [...items],
      );
    case 'object':
      return mapped(
        allOf(
          [...constant.members].map(([key, member]) =>
            mapped(writeConstant(member, at, [...path, key]), (value) => [key, value] as const),
          ),
        ),
        (entries) => Object.fromEntries(entries),
      );
  }
}

/** A schema with what is said of it. One `example` is a list of one. */
export function writeSaid(
  { said, of }: Extract<Shape, { readonly kind: 'said' }>,
  at: ModelPlace,
  scope: Scope,
): Written<JsonSchema> {
  const { title, description, default: otherwise, examples, note, ...others } = said;
  const { asXml, deprecated, extensions, direction, format, more, discriminator, ...left } = others;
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
        { asXml, deprecated, extensions, direction, format, more, discriminator },
        left,
      ),
    ),
    (entries) => Object.fromEntries(entries),
  );
  return joined(annotations, scope.write(of, at), (words, schema) => ({ ...words, ...schema }));
}
