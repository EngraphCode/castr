/** Schemas of a list whose items are all of one schema, and of how many there must be. */

import { isWhole, toDouble } from '../../exact.js';
import type { ArrayPart, Shape } from '../../model.js';
import type { Keywords } from './keywords.js';

/** A count of items: a whole number, not negative, that an array could reach. */
function readCount(schema: Keywords, keyword: string): bigint | undefined {
  const node = schema.takeOf(keyword, 'number');
  const count = node && schema.constant(node);
  if (node === undefined || count?.kind !== 'number') {
    return undefined;
  }
  if (!isWhole(count.value) || count.value.coefficient < 0n) {
    return schema.invalid(node, 'a count is a whole number and not negative');
  }
  const double = toDouble(count.value);
  return double.ok && Number.isSafeInteger(double.value)
    ? BigInt(double.value)
    : schema.unbuilt(node, 'counts beyond any array', 'the count is too great');
}

/** A schema with `type: array`. */
export function readArray(schema: Keywords): Shape | undefined {
  schema.take('type');
  const least = readCount(schema, 'minItems');
  const items = schema.take('items');
  if (items === undefined) {
    return schema.unbuilt(schema.node, 'lists of anything', 'the schema does not state `items`');
  }
  const after = schema.inner(items, { step: 'after' });
  if (after === undefined) {
    return undefined;
  }
  const array: ArrayPart = { after, ...(least !== undefined && { length: { least } }) };
  return { kind: 'by-kind', kinds: { array } };
}
