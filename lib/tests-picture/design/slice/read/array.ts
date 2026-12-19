/** Schemas of a list whose items are all of one schema. */

import type { Shape } from '../../model.js';
import type { Keywords } from './keywords.js';

/** A schema with `type: array`. */
export function readArray(schema: Keywords): Shape | undefined {
  schema.take('type');
  const items = schema.take('items');
  if (items === undefined) {
    return schema.unbuilt(schema.node, 'lists of anything', 'the schema does not state `items`');
  }
  const after = schema.reading.schema(items);
  return after && { kind: 'by-kind', kinds: { array: { after } } };
}
