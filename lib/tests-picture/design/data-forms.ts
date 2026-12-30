/**
 * What stands between a shape and what is sent.
 *
 * OpenAPI 3.2.1, "Parsing and Serializing": "API data has several forms": the serialised form,
 * "a document of a particular media type, an HTTP header value, or part of a URI"; the data
 * form, "intended for use with a Schema Object"; and the application form, which "is beyond the
 * scope of this specification". A shape in the model is always of the data form, so no shape
 * says which it describes. How data is serialised is said by a media type or by a style, and an
 * example says which of the two forms it is given in.
 */

import type { MediaRange } from './model.js';
import { isOfEvents } from './events.js';
import { isOfBytes } from './octets.js';
import { valuesOnLines } from './slice/grammar/value-lines.js';
import { isSameHeader } from './slice/grammar/header-name.js';

/** How the data a shape describes is found in content of one media type. */
type Form =
  | { readonly form: 'a JSON value' }
  /** "as if the values were in an array in the same order" ("Sequential Media Types"). */
  | { readonly form: 'JSON values in order' }
  | { readonly form: 'events' }
  | { readonly form: 'bytes' }
  /** Text that stands for the data that content of another media type holds. */
  | { readonly form: 'as another'; readonly is: MediaRange };

/**
 * "The `schema` in the Media Type Object MUST describe the links as they would be structured in
 * the `application/linkset+json` format" ("Modeling Link Headers").
 */
const LINKS: Form = {
  form: 'as another',
  is: { type: 'application', subtype: 'linkset+json', parameters: new Map() },
};

/** The media types of applications that the text names. */
const OF_APPLICATIONS: ReadonlyMap<string, Form> = new Map<string, Form>([
  ['json', { form: 'a JSON value' }],
  ['linkset+json', { form: 'a JSON value' }],
  ['linkset', LINKS],
  ['jsonl', { form: 'JSON values in order' }],
  ['x-ndjson', { form: 'JSON values in order' }],
  ['json-seq', { form: 'JSON values in order' }],
]);

/** The form of content, or nothing where its media type is not one known here. */
export function formOf(range: MediaRange): Form | undefined {
  if (isOfEvents(range)) {
    return { form: 'events' };
  }
  if (isOfBytes(range)) {
    return { form: 'bytes' };
  }
  return range.type === 'application' ? OF_APPLICATIONS.get(range.subtype) : undefined;
}

/** A character set, and whether a media type states it. */
interface CharacterSet {
  readonly name: string;
  readonly from: 'the media type' | 'the text';
}

/**
 * The character set of an example held elsewhere, as far as a description says it: "if the
 * character set is neither explicitly stated nor determined by the format or media type
 * specification, implementations SHOULD assume UTF-8" ("Criteria for `serializedValue`").
 * Bytes have none.
 */
export function characterSetOf(range: MediaRange): CharacterSet | undefined {
  if (isOfBytes(range)) {
    return undefined;
  }
  const stated = range.parameters.get('charset');
  return stated === undefined
    ? { name: 'UTF-8', from: 'the text' }
    : { name: stated, from: 'the media type' };
}

/**
 * The values of a header in its text, as an example or a `content` gives it. "`Set-Cookie` MUST
 * be handled by placing each value on a separate line, without the header name or the `:`
 * delimiter" ("Representing the `Set-Cookie` Header"). Any other header has one line, whatever
 * is in it.
 */
export function valuesOf(header: string, text: string): readonly string[] {
  return isSameHeader(header, 'Set-Cookie') ? valuesOnLines(text) : [text];
}
