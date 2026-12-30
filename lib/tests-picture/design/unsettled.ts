/**
 * What a description holds that OpenAPI does not settle and that the model itself shows. The
 * whole list of such constructs is `coverage-map/worked-out.ts`.
 */

import type { DefinitionId } from './model.js';
import { partsOf } from './root.js';
import type { Root } from './root.js';

/**
 * Each body with content of no media type. Request Body Object, `content`: "The map SHOULD have
 * at least one entry; if it does not, the behavior is implementation-defined."
 */
export function contentOfNoMediaType({ definitions }: Root): readonly DefinitionId[] {
  return partsOf(definitions.body)
    .filter(({ is }) => is.content.length === 0)
    .map(({ id }) => id);
}
