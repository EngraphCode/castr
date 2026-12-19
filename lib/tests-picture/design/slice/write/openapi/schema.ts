/**
 * Writes the schemas of an OpenAPI 3.1 document, which are JSON Schema 2020-12, as the
 * document's own source said them. A named schema is referred to where the document has it.
 */

import type { Root } from '../../../root.js';
import { lookIn } from '../../look.js';
import { writeReference } from '../json-schema/reference.js';
import { writeSchema } from '../json-schema/schema.js';
import type { Destination } from '../json-schema/scope.js';
import { mapped } from '../refusal.js';

import type { WriteShape } from './writing.js';

/** The writer of a document's schemas, for `writeDocument`. */
export function schemasOf(root: Root): WriteShape {
  const destination: Destination = {
    target: 'openapi-3.1',
    look: lookIn(root),
    refer: (to, from) =>
      mapped(
        writeReference(root, to, from, (name) => ['components', 'schemas', name]),
        ({ schema }) => schema,
      ),
  };
  return (shape, at) => writeSchema(shape, at, destination);
}
