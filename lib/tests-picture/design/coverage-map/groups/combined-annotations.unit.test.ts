import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';

import type { JsonValue } from '../../../refusals/judge.js';
import {
  NONE,
  NUMBER,
  ROOT,
  STRING,
  all,
  at,
  closed,
  fields,
  model,
  named,
  object,
  ref,
} from '../../build.js';
import { canonical } from '../../canonical.js';
import { asStated } from '../../evaluate.js';
import type { Heard } from '../../evaluate.js';
import { constantOf } from '../../exact.js';
import { heardTogether } from '../../heard.js';
import type { AtLeastOne, Bare, Model, Shape } from '../../model.js';
import type { Saying } from '../../shapes.js';
import { owedIn } from '../kinds.js';

import { COMBINED_ANNOTATIONS } from './combined-annotations.js';

type Said = Saying['said'];

function saying(said: Said, of: Bare): Saying {
  return { kind: 'said', said, of };
}

/** What is heard of a value at one key, or of the whole of it. */
function heardOf(read: Model, value: JsonValue, key?: string): readonly Heard[] {
  const outcome = asStated(read, { present: true, value });
  if (!outcome.accepted) {
    throw new Error('the value is refused');
  }
  const notes = key === undefined ? outcome.notes : outcome.notes.below.get(key);
  return notes?.heard ?? [];
}

function togetherOf(shape: Shape, value: JsonValue): ReturnType<typeof heardTogether> {
  return heardTogether(heardOf(model(shape), value));
}

/** Two requests of the Trading 212 API, with the schema both refer to. */
const VALIDITY = at(named('TimeValidity'));
const LASTS = 'Specifies how long the order remains active';
const LIMIT_REQUEST = {
  type: 'object',
  properties: {
    ticker: { type: 'string', examples: ['AAPL_US_EQ'] },
    timeValidity: {
      $ref: '#/$defs/TimeValidity',
      description: 'Expiration',
      examples: ['DAY'],
    },
  },
  $defs: {
    TimeValidity: { type: 'string', enum: ['DAY', 'GOOD_TILL_CANCEL'], description: LASTS },
  },
};
const LIMIT_REQUEST_READ = model(
  object({
    fields: fields({
      ticker: saying({ examples: [constantOf('AAPL_US_EQ')] }, STRING),
      timeValidity: saying(
        { description: 'Expiration', examples: [constantOf('DAY')] },
        ref(VALIDITY),
      ),
    }),
  }),
  [
    [
      VALIDITY,
      saying(
        { description: LASTS },
        { kind: 'values', values: [constantOf('DAY'), constantOf('GOOD_TILL_CANCEL')] },
      ),
    ],
  ],
);

describe('P8h: combined annotations', () => {
  it('owes nothing', () => {
    expect(owedIn(COMBINED_ANNOTATIONS)).toEqual([]);
  });
});

describe('words beside a reference', () => {
  it('are collected with those of its target, theirs first, and each says how it was reached', () => {
    const heard = heardOf(LIMIT_REQUEST_READ, { timeValidity: 'DAY' }, 'timeValidity');

    expect(heard.map(({ said, through }) => [said.description, through])).toEqual([
      ['Expiration', []],
      [LASTS, [VALIDITY]],
    ]);
    expect(heardTogether(heard)).toMatchObject({
      descriptions: ['Expiration', LASTS],
      examples: [constantOf('DAY')],
    });
  });

  it('are never joined to those of its target by canonical', () => {
    const [request, validity] = LIMIT_REQUEST_READ.definitions;

    expect(request && canonical(request.shape)).toEqual(request?.shape);
    expect(validity && canonical(validity.shape)).toEqual(validity?.shape);
  });

  it('change no answer', () => {
    const judge = new Ajv2020().compile(LIMIT_REQUEST);
    const values: readonly JsonValue[] = [
      { timeValidity: 'DAY' },
      { timeValidity: 'WEEK' },
      { timeValidity: 1, ticker: 'A' },
      { ticker: 2 },
      'DAY',
    ];

    expect(
      values.map((value) => asStated(LIMIT_REQUEST_READ, { present: true, value }).accepted),
    ).toEqual(values.map((value) => judge(value)));
  });
});

describe('what several schemas say of one place', () => {
  it('is deprecated, read-only and write-only where any of them says so', () => {
    const read = all(
      saying({ deprecated: true }, STRING),
      saying({ direction: 'read-only' }, STRING),
      STRING,
    );

    expect(togetherOf(read, 'a')).toMatchObject({
      deprecated: true,
      readOnly: true,
      writeOnly: false,
    });
  });

  it('gathers their examples into one list, and keeps each title, description and default', () => {
    const read = saying(
      { title: 'outer', examples: [constantOf('a')], default: constantOf('x') },
      all(
        saying({ title: 'one', examples: [constantOf('b'), constantOf('a')] }, STRING),
        saying({ title: 'outer', description: 'two', default: constantOf('y') }, STRING),
      ),
    );

    expect(togetherOf(read, 'a')).toEqual({
      titles: ['outer', 'one'],
      descriptions: ['two'],
      links: [],
      discriminators: [],
      formats: [],
      extensions: new Map(),
      defaults: [constantOf('x'), constantOf('y')],
      examples: [constantOf('a'), constantOf('b'), constantOf('a')],
      deprecated: false,
      readOnly: false,
      writeOnly: false,
      contents: [],
    });
  });

  it('is only what those that accept the value say, and nothing under a negation', () => {
    const titled = (title: string, of: Bare): Shape => saying({ title }, of);

    expect(
      togetherOf({ kind: 'some', of: [titled('text', STRING), titled('number', NUMBER)] }, 1)
        .titles,
    ).toEqual(['number']);
    expect(togetherOf(all(NUMBER, { kind: 'not', of: titled('text', STRING) }), 1).titles).toEqual(
      [],
    );
  });

  it('holds a schema that says it is both read-only and write-only as two that say one', () => {
    const read = saying(
      { direction: 'read-only' },
      all(saying({ direction: 'write-only' }, STRING)),
    );

    expect(canonical(read)).toEqual(read);
    expect(togetherOf(read, 'a')).toMatchObject({ readOnly: true, writeOnly: true });
  });

  it('is the same before and after canonical', () => {
    const inner = saying(
      { title: 'in', description: 'd', examples: [constantOf('b')], deprecated: true },
      all(saying({ title: 'deepest', description: 'e' }, STRING)),
    );
    const read = saying({ title: 'out', examples: [constantOf('a')] }, all(inner));
    const made = canonical(read);

    expect(togetherOf(made, 'a')).toEqual(togetherOf(read, 'a'));
    expect(canonical(made)).toEqual(made);
  });
});

describe('what two schemas round one shape each say', () => {
  const key = (name: string): Said => ({
    discriminator: { key: name, mapping: new Map(), extensions: new Map() },
  });
  const field = (value: string): Said => ({ extensions: new Map([['x-a', constantOf(value)]]) });

  it.each<readonly [string, Said, Said]>([
    ['a format that decides nothing', { format: 'one' }, { format: 'other' }],
    ['a discriminator', key('one'), key('other')],
    ['a field no format defines', field('one'), field('other')],
  ])('is kept where the two differ, and said once where they do not: %s', (_name, one, other) => {
    const round = (said: Said): Shape => saying(one, { kind: 'all', of: [saying(said, STRING)] });

    expect(canonical(round(other))).toEqual(round(other));
    expect(canonical(round(one))).toEqual(saying(one, STRING));
  });
});

describe('the order of branches', () => {
  const CLOSED = closed(all(object({ fields: fields({ a: STRING }) }), ref(ROOT)));
  const LISTED: Shape = { kind: 'values', values: [constantOf(1), constantOf(2.5)] };
  const ORDERS: readonly AtLeastOne<Shape>[] = [
    [CLOSED, LISTED, NONE],
    [LISTED, NONE, CLOSED],
    [NONE, CLOSED, LISTED],
  ];

  it.each(['all', 'some', 'one'] as const)('means nothing in `%s`: one value', (kind) => {
    const made = ORDERS.map((of) => canonical({ kind, of }));

    expect(made).toEqual([made[0], made[0], made[0]]);
  });

  it('is kept in `first`, where the first to accept is taken', () => {
    const made = ORDERS.map((of) => canonical({ kind: 'first', of }));

    expect(made[0]).not.toEqual(made[1]);
  });

  it('keeps a branch that stands twice, for a choice of exactly one counts it', () => {
    const twice: Shape = { kind: 'one', of: [STRING, NUMBER, STRING] };

    expect(canonical(twice)).toMatchObject({ of: [NUMBER, STRING, STRING] });
    expect(asStated(model(canonical(twice)), { present: true, value: 'a' }).accepted).toBe(false);
  });
});
