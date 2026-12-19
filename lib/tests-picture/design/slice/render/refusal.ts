/**
 * The words of a rejection, for a person to read. The reader gives its parts as data, and
 * this is the one place that makes a sentence of them. Nothing of the compiler reads it.
 */

import { printPointer } from '../grammar/pointer.js';
import type { Place } from '../../types/place.js';
import type { Rejection, SourceNode, Words } from '../read/source.js';

const KINDS: Readonly<Record<SourceNode['kind'], string>> = {
  null: 'null',
  boolean: 'true or false',
  number: 'a number',
  string: 'text',
  array: 'an array',
  object: 'an object',
};

function words(said: Words): string {
  if (typeof said === 'string') {
    return said;
  }
  switch (said.says) {
    case 'a field of':
      return `a field of ${said.part}`;
    case 'the keyword':
      return `the keyword ${said.keyword}`;
    case 'the type':
      return `the type ${said.type}`;
    case 'missing':
      return `${said.field} is missing`;
    case 'no operation':
      return `no operation is named ${said.name}`;
    case 'wanted':
      return `${KINDS[said.kind]} is wanted here`;
  }
}

function place({ steps, where }: Place): string {
  const line = where === 'given as a value' ? where : `line ${where.line}, column ${where.column}`;
  return steps.length === 0 ? line : `${printPointer(steps)} (${line})`;
}

function subject(one: Rejection): string {
  switch (one.kind) {
    case 'NOT-READ':
      return one.case;
    case 'NOT-YET-BUILT':
      return words(one.capability);
    case 'UNEXPRESSIBLE':
      return `from ${one.from} to ${one.to}`;
  }
}

/** One line: the kind of the rejection, what it is of, where, and why. */
export function renderRejection(one: Rejection): string {
  return `${one.kind}: ${subject(one)}, at ${place(one.place)}: ${words(one.why)}`;
}
