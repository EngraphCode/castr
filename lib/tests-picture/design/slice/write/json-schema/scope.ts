/**
 * What every family of the JSON Schema writer makes, and what it is given.
 */

import type { JsonValue } from '../../../../refusals/judge.js';
import type { DefinitionId, Shape } from '../../../model.js';
import type { Look } from '../../branches.js';
import type { ModelPlace, Written } from '../refusal.js';

/** A schema of JSON Schema 2020-12 that is an object, as a value. */
export type JsonSchema = Readonly<Record<string, JsonValue>>;

/** One schema of the keywords of several, which state none twice. */
export function joinKeywords(schemas: readonly JsonSchema[]): JsonSchema {
  return schemas.reduce((all, one) => ({ ...all, ...one }), {});
}

type Write = (shape: Shape, at: ModelPlace) => Written<JsonSchema>;

/**
 * What a schema is written for, which decides what becomes of an object whose source states
 * no policy for unknown keys.
 *
 * - `json-schema`: a validator of its own, which would take silence to accept any key. The
 *   object is refused, until `close.ts` has supplied its closure and said so.
 * - `openapi-3.1`: the document the model was read from, given back. Silence is what its
 *   source said, and whoever reads it again finds the same object with no policy.
 */
type Target = 'json-schema' | 'openapi-3.1';

/** What a schema is written for, and what it may need of the document it is in. */
export interface Destination {
  readonly target: Target;
  readonly look: Look;
  /** A reference to a definition, by its name. */
  readonly refer: (to: DefinitionId, at: ModelPlace) => Written<JsonSchema>;
}

export interface Scope extends Destination {
  /**
   * Whether a shape around the one being written accounts for every key of the object
   * described at this place of a value. If so, a part that states no policy needs none.
   */
  readonly accounted: boolean;
  /** Writes a shape of the same place of a value. */
  readonly write: Write;
  /** The same, where what is being written accounts for every key. */
  readonly writeAccounted: Write;
  /** Writes a shape of a place within the value: of a key, or of an item. */
  readonly writeWithin: Write;
}
