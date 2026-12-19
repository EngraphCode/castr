/**
 * The stream of OpenAPI 3.2.1's own example, "Server-Sent Event Streams": its `itemSchema`
 * written as a value by hand, and judged by Ajv on the schema the text gives.
 */

import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';

import type { JsonValue } from '../refusals/judge.js';

import { EVERY, all, fields, model, ofObjects } from './build.js';
import { range } from './build-boundary.js';
import { canonical } from './canonical.js';
import { asStated } from './evaluate.js';
import { constantOf } from './exact.js';
import { EVENT, eventOf, isOfEvents } from './events.js';
import type { Shape } from './model.js';

const EVENT_SCHEMA = {
  type: 'object',
  required: ['data'],
  properties: {
    data: { type: 'string' },
    event: { type: 'string' },
    id: { type: 'string' },
    retry: { type: 'integer', minimum: 0 },
  },
};
/** The text's `itemSchema`, its `$comment`s left out and what it refers to put in place. */
const ITEM_SCHEMA = {
  allOf: [EVENT_SCHEMA],
  required: ['event'],
  oneOf: [
    { properties: { event: { const: 'addString' } } },
    { properties: { event: { const: 'addInt64' }, data: { format: 'int64' } } },
    {
      properties: {
        event: { const: 'addJSON' },
        data: {
          contentMediaType: 'application/json',
          contentSchema: {
            type: 'object',
            required: ['foo'],
            properties: { foo: { type: 'integer' } },
          },
        },
      },
    },
  ],
};

const only = (text: string): Shape => ({ kind: 'values', values: [constantOf(text)] });
/**
 * What it says of `data` changes nothing that is accepted: a format of numbers says nothing of
 * a string, and the keywords of content are not checked.
 */
const ITEM = eventOf(
  all(ofObjects({ required: new Set(['event']) }), {
    kind: 'one',
    of: [
      ofObjects({ fields: fields({ event: only('addString') }) }),
      ofObjects({ fields: fields({ event: only('addInt64'), data: EVERY }) }),
      ofObjects({ fields: fields({ event: only('addJSON'), data: EVERY }) }),
    ],
  }),
);

/** Those the text gives as the equivalent JSON Lines, and others that no such stream is. */
const EVENTS: readonly JsonValue[] = [
  { event: 'addString', data: 'This data is formatted\nacross two lines', retry: 5 },
  { event: 'addInt64', data: '1234' },
  { event: 'addJSON', data: '{"foo": 42}' },
  { event: 'other', data: 'a' },
  { event: 'addInt64', data: 1234 },
  { event: 'addString', data: 'a', retry: '5' },
  { event: 'addString', data: 'a', retry: -1 },
  { event: 'addString', data: 'a', retry: 1.5 },
  { event: 'addString', data: 'a', id: 7 },
  { data: 'a' },
  { event: 'addString' },
];

function accepts(shape: Shape, value: JsonValue): boolean {
  return asStated(model(canonical(shape)), { present: true, value }).accepted;
}

describe('an event of a stream', () => {
  it.each([
    ['of any stream', EVENT, EVENT_SCHEMA],
    ['of the example', ITEM, ITEM_SCHEMA],
  ])('%s is decided as Ajv does', (_name, shape, schema) => {
    const judged = new Ajv2020({ strict: false, validateFormats: false }).compile(schema);
    const decided = EVENTS.map((event) => accepts(shape, event));

    expect(decided).toEqual(EVENTS.map((event) => judged(event)));
    expect(new Set(decided).size).toBe(2);
  });

  it('has strings where its description names no kind, and a whole number to retry after', () => {
    const described = ofObjects({ fields: fields({ data: EVERY }) });

    expect(accepts(described, { data: 1234 })).toBe(true);
    expect(accepts(eventOf(described), { data: 1234 })).toBe(false);
    expect(accepts(eventOf(described), { data: '1234', retry: 5 })).toBe(true);
  });

  it('is told by its media type', () => {
    expect(isOfEvents(range('text', 'event-stream'))).toBe(true);
    expect(isOfEvents(range('text', 'plain'))).toBe(false);
  });
});
