/** Schemas that choose between others. None is built: each is refused at its keyword. */

import type { Shape } from '../../model.js';
import type { Keywords } from './keywords.js';

/** The keywords that make a schema a choice, whatever stands beside them. */
const CHOICES = ['anyOf', 'oneOf'] as const;

export function isChoice(schema: Keywords): boolean {
  return CHOICES.some((keyword) => schema.peek(keyword) !== undefined);
}

/** A schema with `anyOf` or `oneOf`, whatever type it states beside them. */
export function readChoice(schema: Keywords): Shape | undefined {
  schema.take('type');
  for (const keyword of CHOICES) {
    const branches = schema.take(keyword);
    if (branches !== undefined) {
      schema.unbuilt(branches, `the keyword ${keyword}`, 'the reader does not read choices');
    }
  }
  return undefined;
}
