/**
 * Which keys a value has, and which numbers are one, held to a validator of JSON Schema and to
 * the generated Zod.
 *
 * JSON Schema's `required` asks for the name of a property in the instance (Validation 6.5.3).
 * What a JavaScript object inherits is in no JSON text. Ajv looks for `toString` in what is
 * inherited unless told otherwise, so Hyperjump judges here.
 */

import { registerSchema, validate } from '@hyperjump/json-schema/draft-2020-12';
import { beforeAll, describe, expect, it } from 'vitest';

import type { JsonValue } from '../refusals/judge.js';

import { EVERY, NONE, array, fields, model, object } from './build.js';
import { asStated } from './evaluate.js';
import { exact } from './exact.js';
import type { Shape } from './model.js';
import { compileSchemas, validatorAt } from './slice/proof/agree.js';
import { readSchema } from './slice/read/schema.js';
import { readText } from './slice/read/source.js';

const DIALECT = 'https://json-schema.org/draft/2020-12/schema';

/** A value from its text, for `{ "__proto__": 1 }` written in a program sets no key. */
function read(text: string): JsonValue {
  const value: JsonValue = JSON.parse(text);
  return value;
}

const requires = (key: string): Shape => ({
  kind: 'all',
  of: [object({ required: new Set([key]), rest: 'unstated' })],
});
const CLOSED: Shape = {
  kind: 'rest-of',
  over: object({ fields: fields({ a: EVERY }, []), rest: 'unstated' }),
  keys: NONE,
};
const UNION: Shape = {
  kind: 'some',
  of: [object({ fields: fields({ a: EVERY }, []), rest: 'unstated' }), EVERY],
};
const DISTINCT: Shape = array({ after: 'unstated', distinct: true });

const OBJECTS = ['{}', '{"toString":1}', '{"constructor":1}', '{"__proto__":1}', '{"a":1}'];
const CASES: readonly (readonly [string, string, Shape, readonly string[]])[] = [
  ...['toString', 'constructor', '__proto__'].map(
    (key) =>
      [
        `a required ${key}`,
        `{"type":"object","required":["${key}"]}`,
        requires(key),
        OBJECTS,
      ] as const,
  ),
  [
    'a closure over a composition',
    '{"type":"object","properties":{"a":true},"unevaluatedProperties":false}',
    CLOSED,
    [...OBJECTS, '{"__proto__":{"x":1}}', '{"a":1,"__proto__":null}'],
  ],
  [
    'a union',
    '{"anyOf":[{"type":"object","properties":{"a":true}},true]}',
    UNION,
    [...OBJECTS, '{"__proto__":{"x":1}}'],
  ],
  [
    'distinct items',
    '{"type":"array","uniqueItems":true}',
    DISTINCT,
    [
      '[0,-0]',
      '[{"a":[0]},{"a":[-0.0]}]',
      '[1,1.0]',
      '[0,false]',
      '[[],{}]',
      '[[1],[1,2]]',
      '[{"a":1,"b":2},{"b":2,"a":1}]',
      '[{"__proto__":1},{"__proto__":2}]',
      '[{"__proto__":1},{"__proto__":1}]',
      '[{"toString":1},{}]',
      '[{"toString":1},{"a":1}]',
    ],
  ],
];

describe('the keys and the numbers of a value', () => {
  it.each(CASES)('%s decides as Hyperjump does', async (name, schema, shape, instances) => {
    const id = `https://own-keys.example/${encodeURIComponent(name)}`;
    registerSchema(JSON.parse(schema), id, DIALECT);
    const judged: boolean[] = [];
    for (const text of instances) {
      judged.push((await validate(id, read(text))).valid);
    }

    expect(
      instances.map(
        (text) => asStated(model(shape), { present: true, value: read(text) }).accepted,
      ),
    ).toEqual(judged);
  });

  it('a key named as one that is inherited is produced as it was given', () => {
    const value = read('{"__proto__":{"x":1},"toString":2}');
    const outcome = asStated(model(object({ rest: EVERY })), { present: true, value });

    expect(
      outcome.accepted && outcome.produced.present && JSON.stringify(outcome.produced.value),
    ).toBe('{"__proto__":{"x":1},"toString":2}');
  });
});

describe('a number too great for a program to hold', () => {
  it.each([
    ['1e300', 'counts beyond any array'],
    ['1e9999999999', 'numbers no double holds'],
  ])('%s is refused as a count, where it stands', (count, of) => {
    const text = `{"type":"array","items":{"type":"string"},"minItems":${count}}`;
    const source = readText(text, 'json');

    expect(source.ok ? readSchema(source.value, source.value) : source).toMatchObject({
      ok: false,
      error: [{ kind: 'NOT-YET-BUILT', at: { steps: ['minItems'] }, why: { of } }],
    });
  });

  it('is compared as a bound and as a step', () => {
    const great = exact(1n, 9999999999n);
    const bounded: Shape = {
      kind: 'by-kind',
      kinds: { number: { most: { value: great, exclusive: false }, multipleOf: exact(5n) } },
    };
    const steps: Shape = { kind: 'by-kind', kinds: { number: { multipleOf: great } } };

    expect(
      [bounded, steps].map(
        (shape) => asStated(model(shape), { present: true, value: 1e308 }).accepted,
      ),
    ).toEqual([true, false]);
  });
});

describe('the generated Zod', () => {
  const text = { type: 'string' };
  const forms = {
    text,
    number: { type: 'number' },
    object: { type: 'object', additionalProperties: false },
    list: { type: 'array', items: text },
    choice: { anyOf: [{ type: 'object', additionalProperties: false }, { type: 'null' }] },
  };
  const named = Object.entries(forms).flatMap(([form, schema]) =>
    ['toString', 'constructor', 'valueOf'].map(
      (key) => [`${form} at ${key}`, key, schema] as const,
    ),
  );
  let schemas: Awaited<ReturnType<typeof validatorAt>>[] = [];

  beforeAll(async () => {
    schemas = [];
    for (const [, key, schema] of named) {
      const compiled = compileSchemas({
        Holder: {
          type: 'object',
          properties: { [key]: schema },
          required: [key],
          additionalProperties: false,
        },
      });
      schemas.push(await validatorAt(compiled, 'components', 'Holder'));
    }
  });

  it('refuses an object without a key that it must have and that every object inherits', () => {
    expect(schemas.map((schema) => schema.safeParse({}).success)).toEqual(named.map(() => false));
  });
});
