/**
 * What a shape of the prototype accepts, accounts for and produces.
 *
 * Evaluation has two layers. The first is the shape as stated: it accepts or refuses a
 * value, says what it produces, and notes for each place in the value which keys and
 * items the shapes applied there accounted for. The second is Castr's profile: at each
 * place where the value is an object and an object part that describes it accepted, a
 * key nothing accounted for is refused.
 */

import { isDeepStrictEqual } from 'node:util';

import type { JsonValue } from '../refusals/judge.js';

import {
  ABSENT,
  KNOWN,
  NEARLY,
  NOTHING,
  REFUSED,
  accept,
  isTaken,
  joinedSides,
  merge,
  nearest,
  refusedFor,
} from './evaluate-outcomes.js';
import type { Accepted, Applied, Given, Notes, Outcome, Unknown } from './evaluate-outcomes.js';
import { isStoppedBy, matches, number, string, within } from './evaluate-scalars.js';
import { isObject, isSame, memberOf, objectOf } from './evaluate-values.js';
import type { JsonObject } from './evaluate-values.js';
import { exactOfDouble, exactOfText, isConstant, jsonOf } from './exact.js';
import type {
  ArrayPart,
  ByKey,
  ByKind,
  Deciding,
  DefinitionId,
  Edge,
  Exact,
  MatchedKeys,
  Model,
  ObjectPart,
  Piece,
  Resource,
  ResourceId,
  RestShape,
  Shape,
  Template,
  Tested,
} from './model.js';
import { nothingElse } from './nothing-else.js';
import { resolvedIn } from './shapes.js';
import type { Saying } from './shapes.js';

export type { Given, Heard, Outcome } from './evaluate-outcomes.js';

interface Context {
  readonly model: Model;
  /** The resources entered, outermost first. */
  readonly scope: readonly ResourceId[];
  readonly through: readonly DefinitionId[];
  /** False inside a test, where nothing describes the value. */
  readonly describing: boolean;
  /** True for a side of a Zod intersection: a key that is unknown to it is given back. */
  readonly together: boolean;
}

function definitionAt(model: Model, id: DefinitionId): Shape {
  const { definitions, resources: _resources, entry: _entry, record: _record, ...others } = model;
  nothingElse(others);
  const found = definitions.find((definition) => isDeepStrictEqual(definition.id, id));
  if (found === undefined) {
    throw new Error(`no definition at ${JSON.stringify(id)}`);
  }
  const { id: _id, aliases: _aliases, shape, ...left } = found;
  nothingElse(left);
  return shape;
}

/** The one definition an edge points at, where it is resolved. */
function targetOf({ target, ...left }: Edge): DefinitionId | undefined {
  nothingElse(left);
  return resolvedIn(target);
}

function follow(edge: Edge, id: DefinitionId | undefined, given: Given, context: Context): Applied {
  const target = id ?? targetOf(edge);
  if (target === undefined) {
    throw new Error('a reference with no one target was followed');
  }
  const scope = [...context.scope, target.resource];
  const through = [...context.through, target];
  return apply(definitionAt(context.model, target), given, { ...context, scope, through });
}

function anchorsOf(resource: Resource): Resource['dynamicAnchors'] {
  // What vocabularies it declares is said of schemas written in it, and not of itself.
  const { id: _id, dynamicAnchors, vocabularies: _vocabularies, ...left } = resource;
  nothingElse(left);
  return dynamicAnchors;
}

function inScope(anchor: string, context: Context): DefinitionId | undefined {
  for (const entered of context.scope) {
    const resource = context.model.resources.find((one) => isDeepStrictEqual(one.id, entered));
    const declared = resource && anchorsOf(resource).get(anchor);
    if (declared !== undefined) {
      return declared;
    }
  }
  return undefined;
}

/** Applies a shape to each of some children of a value, gathering what is produced and noted. */
interface Gathered {
  readonly below: Map<string | number, Notes>;
  /** Each refusal, and whether it was near. */
  readonly refusals: boolean[];
}

function child(
  shape: Shape,
  at: string | number,
  given: Given,
  context: Context,
  gathered: Gathered,
): Given {
  const outcome = apply(shape, given, { ...context, together: false });
  if (!outcome.accepted) {
    gathered.refusals.push(outcome.near);
    return ABSENT;
  }
  const already = gathered.below.get(at);
  gathered.below.set(at, already === undefined ? outcome.notes : merge(already, outcome.notes));
  return outcome.produced;
}

function gathering(below: ReadonlyMap<string | number, Notes> = new Map()): Gathered {
  return { below: new Map(below), refusals: [] };
}

function fillsAbsence(shape: Shape, context: Context): boolean {
  switch (shape.kind) {
    case 'absent-becomes':
      return true;
    case 'said':
    case 'tested':
      return fillsAbsence(shape.of, context);
    case 'reference': {
      const target = targetOf(shape.edge);
      return target !== undefined && fillsAbsence(definitionAt(context.model, target), context);
    }
    case 'first':
      return shape.of.some((option) => fillsAbsence(option, context));
    case 'every':
    case 'none':
    case 'by-kind':
    case 'values':
    case 'all':
    case 'some':
    case 'one':
    case 'by-key':
    case 'template':
    case 'not':
    case 'when':
    case 'reference-in-scope':
    case 'rest-of':
      return false;
  }
}

function isClosed(rest: RestShape | 'unstated'): boolean {
  return rest !== 'dropped' && rest !== 'unstated' && rest.kind === 'none';
}

/** What becomes of a key that nothing else in an object part accounts for. */
function restKey(
  rest: ObjectPart['rest'],
  key: string,
  value: JsonValue,
  context: Context,
  gathered: Gathered,
): Given {
  if (rest === 'dropped') {
    return ABSENT;
  }
  const given: Given = { present: true, value };
  return rest === 'unstated' ? given : child(rest, key, given, context, gathered);
}

/** Whether a key is one that a pattern, or a shape of keys, matches. */
function isMatched(one: MatchedKeys, key: string, context: Context): boolean {
  if ('pattern' in one) {
    const { pattern, shape: _shape, ...left } = one;
    nothingElse(left);
    return matches(pattern, key);
  }
  const { keys, shape: _shape, ...left } = one;
  nothingElse(left);
  const given: Given = { present: true, value: key };
  return apply(keys, given, { ...context, describing: false, together: false }).accepted;
}

function knownKey(
  part: ObjectPart,
  key: string,
  value: JsonValue,
  context: Context,
  gathered: Gathered,
): Given | undefined {
  let produced: Given | undefined;
  const field = part.fields?.get(key);
  if (field !== undefined) {
    produced = child(field.shape, key, { present: true, value }, context, gathered);
  }
  for (const one of part.patterns ?? []) {
    if (isMatched(one, key, context)) {
      const through = child(one.shape, key, { present: true, value }, context, gathered);
      produced ??= through;
    }
  }
  return produced;
}

function absentFields(
  part: ObjectPart,
  value: JsonObject,
  context: Context,
  gathered: Gathered,
  produced: Map<string, JsonValue>,
): void {
  for (const [name, { presence, shape, ...left }] of part.fields ?? []) {
    nothingElse(left);
    if (Object.hasOwn(value, name)) {
      continue;
    }
    // A key that must be there is not filled: a default inside its shape is never used.
    if (presence === 'required') {
      gathered.refusals.push(false);
    } else if (fillsAbsence(shape, context)) {
      const filled = child(shape, name, ABSENT, context, gathered);
      if (filled.present) {
        produced.set(name, filled.value);
      }
    }
  }
}

/** Whether a shape of keys lists them, so that Zod knows them all before it sees a value. */
function isListing(shape: Shape, context: Context): boolean {
  switch (shape.kind) {
    case 'values':
      return true;
    case 'first':
    case 'some':
      return shape.of.every((one) => isListing(one, context));
    case 'said':
      return isListing(shape.of, context);
    case 'reference': {
      const target = targetOf(shape.edge);
      return target !== undefined && isListing(definitionAt(context.model, target), context);
    }
    case 'every':
    case 'none':
    case 'by-kind':
    case 'all':
    case 'one':
    case 'by-key':
    case 'template':
    case 'not':
    case 'when':
    case 'tested':
    case 'reference-in-scope':
    case 'rest-of':
    case 'absent-becomes':
      return false;
  }
}

/** The keys that the shape of every key refuses. */
function misnamed({ names }: ObjectPart, value: JsonObject, context: Context): ReadonlySet<string> {
  const test = { ...context, describing: false, together: false };
  const isRefused = (key: string): boolean =>
    names !== undefined && !apply(names, { present: true, value: key }, test).accepted;
  return new Set(Object.keys(value).filter(isRefused));
}

/** The answer of a part that refuses some keys because it does not know them. */
function knowingNot(outcome: Accepted, unknown: Unknown, context: Context): Applied {
  if (unknown.keys.size === 0) {
    return outcome;
  }
  if (context.together) {
    return { ...outcome, unknown };
  }
  return unknown.stops ? REFUSED : NEARLY;
}

function object(part: ObjectPart, value: JsonObject, context: Context): Applied {
  const { fields: _fields, patterns: _patterns, required, names, rest, count, ...left } = part;
  nothingElse(left);
  const gathered = gathering();
  const wrong = misnamed(part, value, context);
  const unknown = new Set(wrong);
  const keys = new Set<string>();
  const produced = new Map<string, JsonValue>();
  for (const [key, member] of Object.entries(value)) {
    if (wrong.has(key)) {
      continue;
    }
    const known = knownKey(part, key, member, context, gathered);
    if (known === undefined && isClosed(rest)) {
      unknown.add(key);
      continue;
    }
    if (known !== undefined || rest !== 'unstated') {
      keys.add(key);
    }
    const through = known ?? restKey(rest, key, member, context, gathered);
    if (through.present) {
      produced.set(key, through.value);
    }
  }
  absentFields(part, value, context, gathered, produced);
  const isWhole =
    [...(required ?? [])].every((key) => Object.hasOwn(value, key)) &&
    (count === undefined || within(Object.keys(value).length, count));
  const stops = wrong.size > 0 && names !== undefined && !isListing(names, context);
  if (!isWhole || gathered.refusals.length > 0) {
    return refusedFor([isWhole && !stops, ...gathered.refusals]);
  }
  const notes: Notes = {
    heard: [],
    keys,
    items: new Set(),
    described: context.describing,
    below: gathered.below,
  };
  const outcome = accept({ present: true, value: objectOf(produced) }, notes);
  return knowingNot(outcome, { keys: unknown, stops }, context);
}

function contained(
  part: ArrayPart,
  value: readonly JsonValue[],
  context: Context,
  gathered: Gathered,
): number[] | undefined {
  const { contains } = part;
  if (contains === undefined) {
    return [];
  }
  const { shape, least, most, ...left } = contains;
  nothingElse(left);
  const matched: number[] = [];
  value.forEach((item, index) => {
    const outcome = apply(
      shape,
      { present: true, value: item },
      { ...context, describing: false, together: false },
    );
    if (outcome.accepted) {
      matched.push(index);
      const already = gathered.below.get(index);
      gathered.below.set(
        index,
        already === undefined ? outcome.notes : merge(already, outcome.notes),
      );
    }
  });
  return within(matched.length, { least, ...(most !== undefined && { most }) })
    ? matched
    : undefined;
}

/**
 * What stands at the positions after the last item given, as far as the last that a default
 * fills. One before it that nothing fills holds nothing, which JSON writes as null.
 */
function filledAfter(
  positions: readonly Shape[],
  given: number,
  context: Context,
  gathered: Gathered,
): readonly JsonValue[] {
  const end = positions.reduce(
    (last, shape, index) => (fillsAbsence(shape, context) ? index + 1 : last),
    0,
  );
  return positions.slice(given, end).map((shape, index) => {
    const filled = fillsAbsence(shape, context)
      ? child(shape, given + index, ABSENT, context, gathered)
      : ABSENT;
    return filled.present ? filled.value : null;
  });
}

function array(part: ArrayPart, value: readonly JsonValue[], context: Context): Applied {
  const { positions = [], after, contains: _contains, length, distinct, ...left } = part;
  nothingElse(left);
  const gathered = gathering();
  const items = new Set<number>();
  const passed = value.map((item, index) => {
    const shape = positions[index] ?? (after === 'unstated' ? undefined : after);
    if (shape === undefined) {
      return item;
    }
    items.add(index);
    const through = child(shape, index, { present: true, value: item }, context, gathered);
    return through.present ? through.value : item;
  });
  const produced = [...passed, ...filledAfter(positions, value.length, context, gathered)];
  const matched = contained(part, value, context, gathered);
  if (length !== undefined && !within(value.length, length)) {
    // Zod checks how long an array is, but a tuple that is too short is none.
    gathered.refusals.push(positions.length === 0);
  }
  const isDistinct =
    distinct !== true ||
    value.every((item, index) => value.findIndex((other) => isSame(other, item)) === index);
  if (matched === undefined || !isDistinct) {
    return REFUSED;
  }
  if (gathered.refusals.length > 0) {
    return refusedFor(gathered.refusals);
  }
  for (const index of matched) {
    items.add(index);
  }
  return accept({ present: true, value: produced }, { ...NOTHING, items, below: gathered.below });
}

function ofNumber(part: ByKind['number'], value: number): Applied {
  if (part === undefined || part === 'any') {
    return part === undefined ? REFUSED : accept({ present: true, value });
  }
  const given = exactOfDouble(value);
  if (number(part, given)) {
    return accept({ present: true, value });
  }
  return isStoppedBy(part, given) ? REFUSED : NEARLY;
}

function ofString(part: ByKind['string'], value: string): Applied {
  if (part === undefined) {
    return REFUSED;
  }
  return part === 'any' || string(part, value) ? accept({ present: true, value }) : NEARLY;
}

function byKind(kinds: ByKind, value: JsonValue, context: Context): Applied {
  const { null: _n, boolean: _b, number: _d, string: _s, array: _a, object: _o, ...left } = kinds;
  nothingElse(left);
  const same: Given = { present: true, value };
  if (value === null) {
    return kinds.null === undefined ? REFUSED : accept(same);
  }
  if (typeof value === 'boolean') {
    return kinds.boolean === undefined ? REFUSED : accept(same);
  }
  if (typeof value === 'number') {
    return ofNumber(kinds.number, value);
  }
  if (typeof value === 'string') {
    return ofString(kinds.string, value);
  }
  const part = Array.isArray(value) ? kinds.array : kinds.object;
  if (part === undefined) {
    return REFUSED;
  }
  if (part === 'any') {
    return accept(same);
  }
  if (Array.isArray(value)) {
    return 'after' in part ? array(part, value, context) : REFUSED;
  }
  return 'rest' in part ? object(part, value, context) : REFUSED;
}

/** The keys of a value that nothing accounts for. One that a default filled is no key of it. */
function looseKeys(given: Given, notes: Notes): readonly string[] {
  return given.present && isObject(given.value)
    ? Object.keys(given.value).filter((key) => !notes.keys.has(key))
    : [];
}

function all(shape: Extract<Shape, { kind: 'all' }>, given: Given, context: Context): Applied {
  const { kind: _kind, of, unknownKeys, ...left } = shape;
  nothingElse(left);
  const side = { ...context, together: unknownKeys === 'together' };
  let joined: Accepted | undefined;
  const refusals: boolean[] = [];
  for (const branch of of) {
    const outcome = apply(branch, given, side);
    if (!outcome.accepted) {
      refusals.push(outcome.near);
      if (!outcome.near) {
        return REFUSED;
      }
      continue;
    }
    const next: Accepted | undefined =
      joined === undefined ? outcome : joinedSides(joined, outcome);
    if (next === undefined) {
      return REFUSED;
    }
    joined = next;
  }
  if (refusals.length > 0) {
    return NEARLY;
  }
  if (joined === undefined) {
    return accept(given);
  }
  const { unknown = KNOWN, ...outcome } = joined;
  return knowingNot(outcome, unknown, context);
}

/** The first option that takes the value. Those after it are not asked. */
function firstOf(options: readonly Shape[], given: Given, context: Context): Applied {
  const [only, ...others] = options;
  if (only !== undefined && others.length === 0) {
    return apply(only, given, context);
  }
  const passed: Applied[] = [];
  for (const option of options) {
    const outcome = apply(option, given, context);
    if (isTaken(outcome)) {
      return outcome;
    }
    passed.push(outcome);
  }
  return nearest(passed);
}

function unordered(
  shape: Extract<Shape, { kind: 'some' | 'one' }>,
  given: Given,
  context: Context,
): Applied {
  const { kind, of, ...left } = shape;
  nothingElse(left);
  const outcomes = of.map((option) => apply(option, given, context));
  const [only, ...others] = outcomes;
  if (only !== undefined && others.length === 0) {
    return only;
  }
  const taken = outcomes.filter(isTaken);
  const [first] = taken;
  if (first === undefined) {
    return kind === 'one' ? REFUSED : nearest(outcomes);
  }
  if (kind === 'one' && taken.length !== 1) {
    return REFUSED;
  }
  if (!taken.every((outcome) => isSameGiven(outcome.produced, first.produced))) {
    throw new Error('a choice with no order has branches that produce different values');
  }
  return accept(first.produced, taken.map((outcome) => outcome.notes).reduce(merge));
}

function isSameGiven(a: Given, b: Given): boolean {
  return a.present && b.present ? isSame(a.value, b.value) : a.present === b.present;
}

function isChosenBy(deciding: Deciding, member: JsonValue | undefined): boolean {
  if (deciding.kind === 'absent') {
    const { kind: _kind, ...left } = deciding;
    nothingElse(left);
    return member === undefined;
  }
  return member !== undefined && isConstant(deciding, member);
}

/** The branch the key chooses, as if it stood alone: no other is asked. */
function byKey(shape: ByKey, value: JsonValue, context: Context): Applied {
  const { kind: _kind, key, branches, otherwise, ...left } = shape;
  nothingElse(left);
  if (!isObject(value)) {
    return REFUSED;
  }
  const member = memberOf(value, key);
  const given: Given = { present: true, value };
  for (const { on, shape: branch, ...others } of branches) {
    nothingElse(others);
    if (on.some((deciding) => isChosenBy(deciding, member))) {
      return apply(branch, given, context);
    }
  }
  const each = branches.map((branch) => branch.shape);
  return otherwise === 'refuse' ? REFUSED : firstOf(each, given, context);
}

/** What `of` produces, where `by` accepts that. */
function tested(shape: Tested, given: Given, context: Context): Applied {
  const { kind: _kind, of, by, ...left } = shape;
  nothingElse(left);
  const outcome = apply(of, given, context);
  if (!outcome.accepted || outcome.unknown?.stops === true) {
    return outcome;
  }
  const test = apply(by, outcome.produced, { ...context, describing: false, together: false });
  return test.accepted ? outcome : refusedFor([test.near]);
}

const WHOLE_TEXT = /^-?\d+$/;
const NUMBER_TEXT = /^-?\d+(?:\.\d+)?$/;
const LEADING_ZEROS = /^(-?)0+(?=\d)/;

/** The number a text is, as a piece is written: zeros before it are passed over. */
function numberWritten(text: string): Exact | undefined {
  const read = NUMBER_TEXT.test(text) ? exactOfText(text.replace(LEADING_ZEROS, '$1')) : undefined;
  return read?.ok === true ? read.value : undefined;
}

/** Whether a text is that of a value which what is said by kind accepts. */
function isTextByKind(kinds: ByKind, text: string): boolean {
  const { null: ofNull, boolean, number: ofNumber, string: ofString, ...without } = kinds;
  const { array: _a, object: _o, ...left } = without;
  nothingElse(left);
  if (
    (ofString !== undefined && (ofString === 'any' || string(ofString, text))) ||
    (ofNull !== undefined && text === 'null') ||
    (boolean !== undefined && (text === 'true' || text === 'false'))
  ) {
    return true;
  }
  const written = ofNumber === undefined ? undefined : numberWritten(text);
  return (
    written !== undefined &&
    ofNumber !== undefined &&
    (ofNumber === 'any' ||
      (number(ofNumber, written) && (ofNumber.whole !== true || WHOLE_TEXT.test(text))))
  );
}

/** Whether a text is that of a value a shape accepts. */
function isTextOf(shape: Shape, text: string, context: Context): boolean {
  const inside = (one: Shape): boolean => isTextOf(one, text, context);
  switch (shape.kind) {
    case 'every':
      return true;
    case 'none':
      return false;
    case 'by-kind':
      return isTextByKind(shape.kinds, text);
    case 'values':
      return shape.values.some((stated) => {
        const value = jsonOf(stated);
        return value.ok && !(value.value instanceof Object) && String(value.value) === text;
      });
    case 'template':
      return isWrittenBy(shape, text, context);
    case 'some':
    case 'first':
      return shape.of.some(inside);
    case 'said':
      return inside(shape.of);
    case 'reference': {
      const target = targetOf(shape.edge);
      return target !== undefined && inside(definitionAt(context.model, target));
    }
    case 'all':
    case 'one':
    case 'by-key':
    case 'not':
    case 'when':
    case 'tested':
    case 'reference-in-scope':
    case 'rest-of':
    case 'absent-becomes':
      throw new Error(
        `the text of a value is not worked out for a shape of the kind ${shape.kind}`,
      );
  }
}

function isPiece(piece: Piece, text: string, context: Context): boolean {
  if (piece.piece === 'text') {
    const { piece: _piece, text: stated, ...left } = piece;
    nothingElse(left);
    return text === stated;
  }
  const { piece: _piece, shape, presence, ...left } = piece;
  nothingElse(left);
  return (presence === 'optional' && text === '') || isTextOf(shape, text, context);
}

/** Whether a string can be cut into the pieces: after each, every place it may have ended. */
function isWrittenBy(shape: Template, text: string, context: Context): boolean {
  const { kind: _kind, pieces, ...left } = shape;
  nothingElse(left);
  const places = Array.from({ length: text.length + 1 }, (_, place) => place);
  let reached: readonly number[] = [0];
  for (const piece of pieces) {
    const from = reached;
    reached = places.filter((end) =>
      from.some((start) => start <= end && isPiece(piece, text.slice(start, end), context)),
    );
  }
  return reached.includes(text.length);
}

function when(shape: Extract<Shape, { kind: 'when' }>, given: Given, context: Context): Applied {
  const { kind: _kind, test: condition, then, otherwise, ...left } = shape;
  nothingElse(left);
  const test = apply(condition, given, { ...context, describing: false, together: false });
  const branch = test.accepted ? then : otherwise;
  const tested = test.accepted ? test.notes : NOTHING;
  if (branch === undefined) {
    return accept(given, tested);
  }
  const taken = apply(branch, given, { ...context, together: false });
  return taken.accepted ? accept(taken.produced, merge(tested, taken.notes)) : REFUSED;
}

function restItems(over: Accepted, items: Shape, context: Context): Applied {
  const { produced } = over;
  if (!produced.present || !Array.isArray(produced.value)) {
    return over;
  }
  const gathered = gathering(over.notes.below);
  const value = produced.value.map((item: JsonValue, index) => {
    if (over.notes.items.has(index)) {
      return item;
    }
    const through = child(items, index, { present: true, value: item }, context, gathered);
    return through.present ? through.value : item;
  });
  if (gathered.refusals.length > 0) {
    return refusedFor(gathered.refusals);
  }
  const every = new Set(value.map((_, index) => index));
  const notes: Notes = { ...over.notes, items: every, below: gathered.below };
  return { ...over, produced: { present: true, value }, notes };
}

function restKeys(over: Accepted, keys: RestShape, given: Given, context: Context): Applied {
  const { produced } = over;
  if (!produced.present || !isObject(produced.value) || !isTaken(over)) {
    return over;
  }
  const loose = new Set(looseKeys(given, over.notes));
  if (isClosed(keys)) {
    const known = Object.entries(produced.value).filter(([key]) => !loose.has(key));
    const value = objectOf(known);
    return knowingNot(
      { ...over, produced: { present: true, value } },
      { keys: loose, stops: false },
      context,
    );
  }
  const gathered = gathering(over.notes.below);
  const value = new Map<string, JsonValue>();
  for (const [key, member] of Object.entries(produced.value)) {
    if (!loose.has(key)) {
      value.set(key, member);
    } else if (keys !== 'dropped') {
      const through = child(keys, key, { present: true, value: member }, context, gathered);
      value.set(key, through.present ? through.value : member);
    }
  }
  if (gathered.refusals.length > 0) {
    return refusedFor(gathered.refusals);
  }
  // A key that was dropped is gone from what is produced, and is accounted for still.
  const every = new Set([...over.notes.keys, ...loose]);
  return accept(
    { present: true, value: objectOf(value) },
    { ...over.notes, keys: every, below: gathered.below },
  );
}

/**
 * A closure that is a side of a Zod intersection is held back until the sides are joined, as that
 * of an object is: one is the other written round it.
 */
function restOf(
  shape: Extract<Shape, { kind: 'rest-of' }>,
  given: Given,
  context: Context,
): Applied {
  const { kind: _kind, over, keys, items, ...left } = shape;
  nothingElse(left);
  let outcome = apply(over, given, context);
  if (outcome.accepted && keys !== undefined) {
    outcome = restKeys(outcome, keys, given, context);
  }
  if (outcome.accepted && items !== undefined) {
    outcome = restItems(outcome, items, context);
  }
  return outcome;
}

function absentBecomes(
  shape: Extract<Shape, { kind: 'absent-becomes' }>,
  given: Given,
  context: Context,
): Applied {
  const { kind: _kind, of, value: stated, checked, ...left } = shape;
  nothingElse(left);
  if (given.present) {
    return apply(of, given, context);
  }
  const value = jsonOf(stated);
  if (!value.ok) {
    throw new Error('a default holds a number that no JavaScript number stands for');
  }
  const filled: Given = { present: true, value: value.value };
  return checked ? apply(of, filled, context) : accept(filled);
}

/** Whether a shape that looks at a value whole accepts it. */
function listed(
  shape: Extract<Shape, { kind: 'every' | 'none' | 'values' }>,
  value: JsonValue,
): boolean {
  if (shape.kind === 'values') {
    const { kind: _kind, values, ...left } = shape;
    nothingElse(left);
    return values.some((stated) => isConstant(stated, value));
  }
  const { kind, ...left } = shape;
  nothingElse(left);
  return kind === 'every';
}

function present(shape: Shape, value: JsonValue, context: Context): Applied {
  const given: Given = { present: true, value };
  switch (shape.kind) {
    case 'every':
    case 'none':
    case 'values':
      return listed(shape, value) ? accept(given) : REFUSED;
    case 'by-kind': {
      const { kind: _kind, kinds, ...left } = shape;
      nothingElse(left);
      return byKind(kinds, value, context);
    }
    case 'all':
      return all(shape, given, context);
    case 'some':
    case 'one':
      return unordered(shape, given, context);
    case 'first': {
      const { kind: _kind, of, ...left } = shape;
      nothingElse(left);
      return firstOf(of, given, context);
    }
    case 'by-key':
      return byKey(shape, value, context);
    case 'template':
      return typeof value === 'string' && isWrittenBy(shape, value, context)
        ? accept(given)
        : REFUSED;
    case 'not': {
      const { kind: _kind, of, ...left } = shape;
      nothingElse(left);
      return apply(of, given, { ...context, describing: false, together: false }).accepted
        ? REFUSED
        : accept(given);
    }
    case 'when':
      return when(shape, given, context);
    case 'rest-of':
      return restOf(shape, given, context);
    case 'reference':
    case 'reference-in-scope':
    case 'absent-becomes':
    case 'said':
    case 'tested':
      return through(shape, given, context);
  }
}

/** What is said of a shape is heard where the shape accepts. It changes no answer. */
function saidOf(shape: Saying, given: Given, context: Context): Applied {
  const { kind: _kind, said, of, ...left } = shape;
  nothingElse(left);
  const outcome = apply(of, given, context);
  if (!outcome.accepted) {
    return outcome;
  }
  const { notes } = outcome;
  const heard = [{ said, through: context.through }, ...notes.heard];
  return { ...outcome, notes: { ...notes, heard } };
}

type Passing = 'reference' | 'reference-in-scope' | 'absent-becomes' | 'said' | 'tested';

/** The nodes that pass a value, or an absence, to another shape. */
function through(
  shape: Extract<Shape, { readonly kind: Passing }>,
  given: Given,
  context: Context,
): Applied {
  switch (shape.kind) {
    case 'reference': {
      const { kind: _kind, edge, ...left } = shape;
      nothingElse(left);
      return follow(edge, undefined, given, context);
    }
    case 'reference-in-scope': {
      const { kind: _kind, anchor, edge, ...left } = shape;
      nothingElse(left);
      return follow(edge, inScope(anchor, context), given, context);
    }
    case 'absent-becomes':
      return absentBecomes(shape, given, context);
    case 'said':
      return saidOf(shape, given, context);
    case 'tested':
      return tested(shape, given, context);
  }
}

function apply(shape: Shape, given: Given, context: Context): Applied {
  if (given.present) {
    return present(shape, given.value, context);
  }
  switch (shape.kind) {
    case 'reference':
    case 'reference-in-scope':
    case 'absent-becomes':
    case 'said':
    case 'tested':
      return through(shape, given, context);
    case 'first':
      return firstOf(shape.of, given, context);
    case 'every':
    case 'none':
    case 'by-kind':
    case 'values':
    case 'all':
    case 'some':
    case 'one':
    case 'by-key':
    case 'template':
    case 'not':
    case 'when':
    case 'rest-of':
      return REFUSED;
  }
}

/** Whether Castr's profile refuses a value: an object described somewhere holds a key nothing accounts for. */
function profileRefuses(value: JsonValue, notes: Notes): boolean {
  if (Array.isArray(value)) {
    return value.some((item, index) => {
      const below = notes.below.get(index);
      return below !== undefined && profileRefuses(item, below);
    });
  }
  if (!isObject(value)) {
    return false;
  }
  return Object.entries(value).some(([key, member]) => {
    const below = notes.below.get(key);
    return (
      (notes.described && !notes.keys.has(key)) ||
      (below !== undefined && profileRefuses(member, below))
    );
  });
}

/**
 * Evaluates a value against the model's entry as its source states it: the first layer.
 */
export function asStated(model: Model, given: Given): Outcome {
  const context: Context = {
    model,
    scope: [model.entry.resource],
    through: [],
    describing: true,
    together: false,
  };
  const outcome = apply(definitionAt(model, model.entry), given, context);
  return outcome.accepted
    ? { accepted: true, notes: outcome.notes, produced: outcome.produced }
    : { accepted: false };
}

/**
 * Evaluates a value against the model's entry under Castr's profile: both layers.
 */
export function underProfile(model: Model, value: JsonValue): Outcome {
  const stated = asStated(model, { present: true, value });
  return stated.accepted && profileRefuses(value, stated.notes) ? { accepted: false } : stated;
}
