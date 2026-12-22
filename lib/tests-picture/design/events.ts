/**
 * Server-sent events, described as they are once parsed.
 *
 * OpenAPI 3.2.1, "Special Considerations for Server-Sent Events": "implementations MUST work
 * with event data after it has been parsed", and "Field value types MUST be handled as
 * specified by the `text/event-stream` specification (e.g. the `retry` field value is modeled
 * as a JSON number that is expected to be of JSON Schema `type: integer`), and fields not given
 * an explicit value type MUST be handled as strings".
 *
 * A media type in the model is `text/event-stream` and nothing more need be said: `Media.each`
 * is the shape of one parsed event. What a description leaves out of that shape is here.
 */

import { STRING, all, fields, object } from './build.js';
import { exact } from './exact.js';
import type { Bare, MediaRange, Shape } from './model.js';

/**
 * Every event, whatever is described: the text's "generic schema for the `text/event-stream`
 * media type". A field of another name is ignored in parsing, so none is ever met.
 */
export const EVENT: Bare = object({
  fields: fields(
    {
      data: STRING,
      event: STRING,
      id: STRING,
      retry: {
        kind: 'by-kind',
        kinds: { number: { whole: true, least: { value: exact(0n), exclusive: false } } },
      },
    },
    ['data'],
  ),
});

export function isOfEvents({ type, subtype }: MediaRange): boolean {
  return type === 'text' && subtype === 'event-stream';
}

/** What one event of a stream is, where a description gives this shape for each. */
export function eventOf(described: Shape): Shape {
  return all(EVENT, described);
}
