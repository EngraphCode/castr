/**
 * Finds each number, regular expression and step of a document that its type takes and that
 * says nothing.
 */

import { KINDS, distinct } from './definition-faults.js';
import type { ByKind, DefinitionId, Exact, Pattern, Step } from './model.js';
import { objectsIn } from './objects-in.js';
import type { Definitions } from './types/filed.js';
import type { StringFormat } from './types/format.js';
import type { Kind } from './types/kind.js';
import type { ValueFault } from './value-fault.js';

/** A document, as far as what it defines. */
interface Defining {
  readonly definitions: Definitions;
}

/** A step that counts, or that goes through data, where an index is a number. */
type Counting = Extract<Step, { readonly index: number } | { readonly step: 'data' }>;

function isByKind(value: object): value is { readonly kinds: ByKind } {
  return 'kinds' in value && 'kind' in value && value.kind === 'by-kind';
}

function isPattern(value: object): value is Pattern {
  return 'dialect' in value && 'source' in value && 'flags' in value;
}

function isCounting(value: object): value is Counting {
  return 'step' in value && ('index' in value || value.step === 'data');
}

/** How many of something a format counts, where that is fewer than there can be. */
function countOfNone(format: StringFormat): bigint | undefined {
  if (format.name === 'nanoid') {
    return format.length < 1n ? format.length : undefined;
  }
  const precision = 'precision' in format ? format.precision : undefined;
  return typeof precision === 'bigint' && precision < 0n ? precision : undefined;
}

function countsOfNone({ string }: ByKind): readonly Pick<Counted, 'name' | 'count'>[] {
  const format = string === undefined || string === 'any' ? undefined : string.format;
  const count = format && countOfNone(format);
  return format === undefined || count === undefined ? [] : [{ name: format.name, count }];
}

type Counted = Extract<ValueFault, { readonly fault: 'count of no format' }>;

function multiplesOfNone({ number }: ByKind): readonly Exact[] {
  return number === undefined || number === 'any'
    ? []
    : [number.multipleOf, number.nearMultipleOf]
        .filter((of) => of !== undefined)
        .filter(({ coefficient }) => coefficient <= 0n);
}

function hasNoSuchFlags({ flags }: Pattern): boolean {
  return new Set(flags).size < flags.length || (flags.includes('u') && flags.includes('v'));
}

function isIndex(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0 && !Object.is(value, -0);
}

function isOfNoPlace(step: Counting): boolean {
  return step.step === 'data'
    ? step.path.some((one) => typeof one === 'number' && !isIndex(one))
    : !isIndex(step.index);
}

function faultsOf(kind: Kind, id: DefinitionId, is: object): readonly ValueFault[] {
  const held = objectsIn(is);
  const kinds = held.filter(isByKind).map((one) => one.kinds);
  return [
    ...distinct(kinds.flatMap(countsOfNone)).map((one) => ({
      fault: 'count of no format' as const,
      kind,
      id,
      ...one,
    })),
    ...distinct(kinds.flatMap(multiplesOfNone)).map((of) => ({
      fault: 'multiple of none' as const,
      kind,
      id,
      of,
    })),
    ...distinct(held.filter(isPattern).filter(hasNoSuchFlags)).map((pattern) => ({
      fault: 'flags of none' as const,
      kind,
      id,
      pattern,
    })),
  ];
}

/** Every number, regular expression and step of a document that says nothing. */
export function valueFaultsIn(root: Defining): readonly ValueFault[] {
  return [
    ...Object.values(KINDS).flatMap((kind) =>
      root.definitions[kind].flatMap(({ id, is }) => (is ? faultsOf(kind, id, is) : [])),
    ),
    ...distinct(objectsIn(root).filter(isCounting).filter(isOfNoPlace)).map((step) => ({
      fault: 'step to no place' as const,
      step,
    })),
  ];
}
