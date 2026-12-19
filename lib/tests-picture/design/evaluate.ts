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

import { matches, number, string, within } from './evaluate-scalars.js';
import { exactOfDouble, exactOfText, isConstant, jsonOf } from './exact.js';
import type {
  ArrayPart,
  ByKey,
  ByKind,
  Deciding,
  DefinitionId,
  Edge,
  Exact,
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

/** A value, or the absence of one at a key, a position or the top. */
export type Given =
  { readonly present: true; readonly value: JsonValue } | { readonly present: false };

/** Something said of a place of a value, by a shape that was applied there and accepted it. */
export interface Heard {
  readonly said: Saying['said'];
  /** The definitions the references followed on the way led to. None is beside the entry. */
  readonly through: readonly DefinitionId[];
}

/** What the shapes applied at one place of a value accounted for, and what they say of it. */
interface Notes {
  /** The words nearest the entry first. What a shape that refused says is not here. */
  readonly heard: readonly Heard[];
  readonly keys: ReadonlySet<string>;
  readonly items: ReadonlySet<number>;
  /** Whether an object part in a describing position accepted the value here. */
  readonly described: boolean;
  readonly below: ReadonlyMap<string | number, Notes>;
  /** A rest this object part would apply, were it not a side of a Zod intersection. */
  readonly held?: 'closed' | 'dropped';
}

export type Outcome =
  | { readonly accepted: true; readonly notes: Notes; readonly produced: Given }
  | { readonly accepted: false };

interface Context {
  readonly model: Model;
  /** The resources entered, outermost first. */
  readonly scope: readonly ResourceId[];
  readonly through: readonly DefinitionId[];
  /** False inside a test, where nothing describes the value. */
  readonly describing: boolean;
  /** True for a side of a Zod intersection, until its object part is reached. */
  readonly together: boolean;
}

const REFUSED: Outcome = { accepted: false };
const NOTHING: Notes = {
  heard: [],
  keys: new Set(),
  items: new Set(),
  described: false,
  below: new Map(),
};
const ABSENT: Given = { present: false };

function accept(produced: Given, notes: Notes = NOTHING): Outcome {
  return { accepted: true, notes, produced };
}

function merge(a: Notes, b: Notes): Notes {
  const below = new Map(a.below);
  for (const [at, notes] of b.below) {
    const already = below.get(at);
    below.set(at, already === undefined ? notes : merge(already, notes));
  }
  return {
    heard: [...a.heard, ...b.heard],
    keys: new Set([...a.keys, ...b.keys]),
    items: new Set([...a.items, ...b.items]),
    described: a.described || b.described,
    below,
  };
}

function isObject(value: JsonValue): value is Record<string, JsonValue> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** What two branches of an `all` produce together, or nothing if they cannot agree. */
function together(a: JsonValue, b: JsonValue): Given {
  if (isObject(a) && isObject(b)) {
    const merged: Record<string, JsonValue> = { ...a };
    for (const [key, value] of Object.entries(b)) {
      const already = merged[key];
      const member = already === undefined ? { present: true, value } : together(already, value);
      if (!member.present) {
        return ABSENT;
      }
      merged[key] = member.value;
    }
    return { present: true, value: merged };
  }
  return isDeepStrictEqual(a, b) ? { present: true, value: a } : ABSENT;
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

function follow(edge: Edge, id: DefinitionId | undefined, given: Given, context: Context): Outcome {
  const target = id ?? targetOf(edge);
  if (target === undefined) {
    throw new Error('a reference with no one target was followed');
  }
  const scope = [...context.scope, target.resource];
  const through = [...context.through, target];
  return apply(definitionAt(context.model, target), given, { ...context, scope, through });
}

function anchorsOf(resource: Resource): Resource['dynamicAnchors'] {
  const { id: _id, dynamicAnchors, ...left } = resource;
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
  refused: boolean;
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
    gathered.refused = true;
    return ABSENT;
  }
  const already = gathered.below.get(at);
  gathered.below.set(at, already === undefined ? outcome.notes : merge(already, outcome.notes));
  return outcome.produced;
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
    case 'every':
    case 'none':
    case 'by-kind':
    case 'values':
    case 'all':
    case 'some':
    case 'one':
    case 'first':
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

function heldRest(rest: ObjectPart['rest'], context: Context): 'closed' | 'dropped' | undefined {
  if (!context.together) {
    return undefined;
  }
  if (rest === 'dropped') {
    return 'dropped';
  }
  return isClosed(rest) ? 'closed' : undefined;
}

function restKey(
  part: ObjectPart,
  key: string,
  value: JsonValue,
  context: Context,
  gathered: Gathered,
  held: boolean,
): { readonly accounted: boolean; readonly produced: Given } {
  if (part.rest === 'unstated' || held) {
    return { accounted: false, produced: { present: true, value } };
  }
  if (part.rest === 'dropped') {
    return { accounted: true, produced: ABSENT };
  }
  return {
    accounted: true,
    produced: child(part.rest, key, { present: true, value }, context, gathered),
  };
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
  for (const { pattern, shape, ...left } of part.patterns ?? []) {
    nothingElse(left);
    if (matches(pattern, key)) {
      const through = child(shape, key, { present: true, value }, context, gathered);
      produced ??= through;
    }
  }
  return produced;
}

function absentFields(
  part: ObjectPart,
  value: Record<string, JsonValue>,
  context: Context,
  gathered: Gathered,
  produced: Record<string, JsonValue>,
): void {
  for (const [name, { presence, shape, ...left }] of part.fields ?? []) {
    nothingElse(left);
    if (name in value) {
      continue;
    }
    // A key that must be there is not filled: a default inside its shape is never used.
    if (presence === 'required') {
      gathered.refused = true;
    } else if (fillsAbsence(shape, context)) {
      const filled = child(shape, name, ABSENT, context, gathered);
      if (filled.present) {
        produced[name] = filled.value;
      }
    }
  }
}

function namesHold(part: ObjectPart, keys: readonly string[], context: Context): boolean {
  const { names } = part;
  return (
    names === undefined ||
    keys.every(
      (key) =>
        apply(names, { present: true, value: key }, { ...context, describing: false }).accepted,
    )
  );
}

function object(part: ObjectPart, value: Record<string, JsonValue>, context: Context): Outcome {
  const {
    fields: _fields,
    patterns: _patterns,
    required,
    names: _names,
    rest: _rest,
    count,
    ...left
  } = part;
  nothingElse(left);
  const gathered: Gathered = { below: new Map(), refused: false };
  const held = heldRest(part.rest, context);
  const keys = new Set<string>();
  const produced: Record<string, JsonValue> = {};
  for (const [key, member] of Object.entries(value)) {
    const known = knownKey(part, key, member, context, gathered);
    const rest =
      known === undefined
        ? restKey(part, key, member, context, gathered, held !== undefined)
        : undefined;
    if (known !== undefined || rest?.accounted === true) {
      keys.add(key);
    }
    const through = known ?? rest?.produced ?? ABSENT;
    if (through.present) {
      produced[key] = through.value;
    }
  }
  absentFields(part, value, context, gathered, produced);
  const present = Object.keys(value);
  const whole =
    !gathered.refused &&
    [...(required ?? [])].every((key) => key in value) &&
    namesHold(part, present, context) &&
    (count === undefined || within(present.length, count));
  if (!whole) {
    return REFUSED;
  }
  const notes: Notes = {
    heard: [],
    keys,
    items: new Set(),
    described: context.describing,
    below: gathered.below,
    ...(held === undefined ? {} : { held }),
  };
  return accept({ present: true, value: produced }, notes);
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

function array(part: ArrayPart, value: readonly JsonValue[], context: Context): Outcome {
  const { positions = [], after, contains: _contains, length, distinct, ...left } = part;
  nothingElse(left);
  const gathered: Gathered = { below: new Map(), refused: false };
  const items = new Set<number>();
  const produced = value.map((item, index) => {
    const shape = positions[index] ?? (after === 'unstated' ? undefined : after);
    if (shape === undefined) {
      return item;
    }
    items.add(index);
    const through = child(shape, index, { present: true, value: item }, context, gathered);
    return through.present ? through.value : item;
  });
  const matched = contained(part, value, context, gathered);
  const whole =
    !gathered.refused &&
    matched !== undefined &&
    (length === undefined || within(value.length, length)) &&
    (distinct !== true ||
      value.every(
        (item, index) => value.findIndex((other) => isDeepStrictEqual(other, item)) === index,
      ));
  if (!whole) {
    return REFUSED;
  }
  for (const index of matched) {
    items.add(index);
  }
  return accept({ present: true, value: produced }, { ...NOTHING, items, below: gathered.below });
}

function byKind(kinds: ByKind, value: JsonValue, context: Context): Outcome {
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
    const part = kinds.number;
    return part !== undefined && (part === 'any' || number(part, exactOfDouble(value)))
      ? accept(same)
      : REFUSED;
  }
  if (typeof value === 'string') {
    const part = kinds.string;
    return part !== undefined && (part === 'any' || string(part, value)) ? accept(same) : REFUSED;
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

/** A key no side of a Zod intersection accounts for: refused, dropped or kept. */
function settleHeld(sides: readonly Notes[], notes: Notes, given: Given, produced: Given): Outcome {
  const held = sides.flatMap((side) => (side.held === undefined ? [] : [side.held]));
  if (held.length === 0 || !produced.present || !isObject(produced.value)) {
    return accept(produced, notes);
  }
  const loose = looseKeys(given, notes);
  if (loose.length === 0) {
    return accept(produced, notes);
  }
  if (!held.includes('dropped')) {
    return REFUSED;
  }
  const kept = Object.fromEntries(
    Object.entries(produced.value).filter(([key]) => !loose.includes(key)),
  );
  return accept(
    { present: true, value: kept },
    { ...notes, keys: new Set([...notes.keys, ...loose]) },
  );
}

/** What two branches produce together; undefined where they cannot agree. */
function both(a: Given, b: Given): Given | undefined {
  if (!a.present || !b.present) {
    return a.present === b.present ? a : undefined;
  }
  const merged = together(a.value, b.value);
  return merged.present ? merged : undefined;
}

function all(shape: Extract<Shape, { kind: 'all' }>, given: Given, context: Context): Outcome {
  const { kind: _kind, of, unknownKeys, ...left } = shape;
  nothingElse(left);
  const side = { ...context, together: unknownKeys === 'together' };
  let notes = NOTHING;
  let produced: Given | undefined;
  const sides: Notes[] = [];
  for (const branch of of) {
    const outcome = apply(branch, given, side);
    if (!outcome.accepted) {
      return REFUSED;
    }
    sides.push(outcome.notes);
    notes = merge(notes, outcome.notes);
    produced = produced === undefined ? outcome.produced : both(produced, outcome.produced);
    if (produced === undefined) {
      return REFUSED;
    }
  }
  produced ??= given;
  return unknownKeys === 'together'
    ? settleHeld(sides, notes, given, produced)
    : accept(produced, notes);
}

function accepting(
  branches: readonly Shape[],
  given: Given,
  context: Context,
): Extract<Outcome, { accepted: true }>[] {
  const side = { ...context, together: false };
  return branches.flatMap((branch) => {
    const outcome = apply(branch, given, side);
    return outcome.accepted ? [outcome] : [];
  });
}

function unordered(
  shape: Extract<Shape, { kind: 'some' | 'one' }>,
  given: Given,
  context: Context,
): Outcome {
  const { kind, of, ...left } = shape;
  nothingElse(left);
  const outcomes = accepting(of, given, context);
  const [first] = outcomes;
  if (first === undefined || (kind === 'one' && outcomes.length !== 1)) {
    return REFUSED;
  }
  if (!outcomes.every((outcome) => isDeepStrictEqual(outcome.produced, first.produced))) {
    throw new Error('a choice with no order has branches that produce different values');
  }
  return accept(first.produced, outcomes.map((outcome) => outcome.notes).reduce(merge));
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
function byKey(shape: ByKey, value: JsonValue, context: Context): Outcome {
  const { kind: _kind, key, branches, otherwise, ...left } = shape;
  nothingElse(left);
  if (!isObject(value)) {
    return REFUSED;
  }
  const member = Object.hasOwn(value, key) ? value[key] : undefined;
  const given: Given = { present: true, value };
  for (const { on, shape: branch, ...others } of branches) {
    nothingElse(others);
    if (on.some((deciding) => isChosenBy(deciding, member))) {
      return apply(branch, given, context);
    }
  }
  const each = branches.map((branch) => branch.shape);
  return otherwise === 'refuse' ? REFUSED : (accepting(each, given, context)[0] ?? REFUSED);
}

/** What `of` produces, where `by` accepts that. */
function tested(shape: Tested, given: Given, context: Context): Outcome {
  const { kind: _kind, of, by, ...left } = shape;
  nothingElse(left);
  const outcome = apply(of, given, context);
  const test = { ...context, describing: false, together: false };
  return outcome.accepted && apply(by, outcome.produced, test).accepted ? outcome : REFUSED;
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

function when(shape: Extract<Shape, { kind: 'when' }>, given: Given, context: Context): Outcome {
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

function restItems(
  over: Extract<Outcome, { accepted: true }>,
  items: Shape,
  context: Context,
): Outcome {
  const { produced } = over;
  if (!produced.present || !Array.isArray(produced.value)) {
    return over;
  }
  const gathered: Gathered = { below: new Map(over.notes.below), refused: false };
  const value = produced.value.map((item: JsonValue, index) => {
    if (over.notes.items.has(index)) {
      return item;
    }
    const through = child(items, index, { present: true, value: item }, context, gathered);
    return through.present ? through.value : item;
  });
  if (gathered.refused) {
    return REFUSED;
  }
  const every = new Set(value.map((_, index) => index));
  return accept({ present: true, value }, { ...over.notes, items: every, below: gathered.below });
}

function restKeys(
  over: Extract<Outcome, { accepted: true }>,
  keys: RestShape,
  given: Given,
  context: Context,
): Outcome {
  const { produced } = over;
  if (!produced.present || !isObject(produced.value) || over.notes.held !== undefined) {
    return over;
  }
  const held = heldRest(keys, context);
  if (held !== undefined) {
    return accept(produced, {
      ...over.notes,
      described: over.notes.described || context.describing,
      held,
    });
  }
  const gathered: Gathered = { below: new Map(over.notes.below), refused: false };
  const value: Record<string, JsonValue> = {};
  const loose = looseKeys(given, over.notes);
  for (const [key, member] of Object.entries(produced.value)) {
    if (!loose.includes(key)) {
      value[key] = member;
    } else if (keys !== 'dropped') {
      const through = child(keys, key, { present: true, value: member }, context, gathered);
      value[key] = through.present ? through.value : member;
    }
  }
  if (gathered.refused) {
    return REFUSED;
  }
  // A key that was dropped is gone from what is produced, and is accounted for still.
  const every = new Set([...over.notes.keys, ...loose]);
  return accept({ present: true, value }, { ...over.notes, keys: every, below: gathered.below });
}

/**
 * A closure that is a side of a Zod intersection is held back until the sides are joined, as that
 * of an object is: one is the other written round it.
 */
function restOf(
  shape: Extract<Shape, { kind: 'rest-of' }>,
  given: Given,
  context: Context,
): Outcome {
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
): Outcome {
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

function present(shape: Shape, value: JsonValue, context: Context): Outcome {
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
      return accepting(of, given, context)[0] ?? REFUSED;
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
function saidOf(shape: Saying, given: Given, context: Context): Outcome {
  const { kind: _kind, said, of, ...left } = shape;
  nothingElse(left);
  const outcome = apply(of, given, context);
  if (!outcome.accepted) {
    return outcome;
  }
  const { notes, produced } = outcome;
  return accept(produced, {
    ...notes,
    heard: [{ said, through: context.through }, ...notes.heard],
  });
}
type Passing = 'reference' | 'reference-in-scope' | 'absent-becomes' | 'said' | 'tested';

/** The nodes that pass a value, or an absence, to another shape. */
function through(
  shape: Extract<Shape, { readonly kind: Passing }>,
  given: Given,
  context: Context,
): Outcome {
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

function apply(shape: Shape, given: Given, context: Context): Outcome {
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
    case 'every':
    case 'none':
    case 'by-kind':
    case 'values':
    case 'all':
    case 'some':
    case 'one':
    case 'first':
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
  return apply(definitionAt(model, model.entry), given, context);
}

/**
 * Evaluates a value against the model's entry under Castr's profile: both layers.
 */
export function underProfile(model: Model, value: JsonValue): Outcome {
  const stated = asStated(model, { present: true, value });
  return stated.accepted && profileRefuses(value, stated.notes) ? REFUSED : stated;
}
