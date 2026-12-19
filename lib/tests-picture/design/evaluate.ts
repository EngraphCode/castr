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

import { compare, exactOfDouble, isConstant, isMultipleOf, isWhole, jsonOf } from './exact.js';
import type {
  ArrayPart,
  Bound,
  ByKey,
  ByKind,
  Deciding,
  DefinitionId,
  Edge,
  Exact,
  Model,
  NumberPart,
  ObjectPart,
  Pattern,
  ResourceId,
  RestShape,
  Shape,
  StringPart,
} from './model.js';
import { nothingElse } from './nothing-else.js';
import { NUMBER_FORMATS } from './number-formats.js';
import type { Saying } from './shapes.js';
import { judgeOf } from './string-formats.js';
import type { NumberFormat } from './types/format.js';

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
  const found = model.definitions.find((definition) => isDeepStrictEqual(definition.id, id));
  if (found === undefined) {
    throw new Error(`no definition at ${JSON.stringify(id)}`);
  }
  return found.shape;
}

/** The one definition an edge points at, where it is resolved. */
function targetOf({ target, ...left }: Edge): DefinitionId | undefined {
  nothingElse(left);
  return target.state === 'resolved' ? target.to : undefined;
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

function inScope(anchor: string, context: Context): DefinitionId | undefined {
  for (const entered of context.scope) {
    const resource = context.model.resources.find((one) => isDeepStrictEqual(one.id, entered));
    const declared = resource?.dynamicAnchors.get(anchor);
    if (declared !== undefined) {
      return declared;
    }
  }
  return undefined;
}

function matches(pattern: Pattern, text: string): boolean {
  return new RegExp(pattern.source, pattern.flags.join('')).test(text);
}

function within(
  count: number,
  range: { readonly least?: bigint; readonly most?: bigint },
): boolean {
  const n = BigInt(count);
  return (
    (range.least === undefined || n >= range.least) && (range.most === undefined || n <= range.most)
  );
}

/** Whether a number is on the side of a bound that it must be, or on an inclusive one. */
function isWithinBound(given: Exact, bound: Bound | undefined, side: 'least' | 'most'): boolean {
  if (bound === undefined) {
    return true;
  }
  const { value, exclusive, ...left } = bound;
  nothingElse(left);
  const inside = side === 'least' ? compare(given, value) : compare(value, given);
  return inside > 0 || (inside === 0 && !exclusive);
}

/** Whether a number is one its format takes. Which a format does not say is not guessed. */
function isOfFormat({ name, ...left }: NumberFormat, value: number): boolean {
  nothingElse(left);
  const range = NUMBER_FORMATS[name];
  if (range === 'its values are not listed') {
    throw new Error(`no specification says which numbers the format ${name} takes`);
  }
  return range === 'takes every double' || number(range, value);
}

function number(part: NumberPart, value: number): boolean {
  const { whole, least, most, multipleOf, format, ...left } = part;
  nothingElse(left);
  const given = exactOfDouble(value);
  return (
    (whole !== true || isWhole(given)) &&
    isWithinBound(given, least, 'least') &&
    isWithinBound(given, most, 'most') &&
    (multipleOf === undefined || isMultipleOf(given, multipleOf)) &&
    (format === undefined || isOfFormat(format, value))
  );
}

function string(part: StringPart, value: string): boolean {
  const { length, patterns, format, ...left } = part;
  nothingElse(left);
  return (
    (length === undefined || within([...value].length, length)) &&
    (patterns ?? []).every((pattern) => matches(pattern, value)) &&
    (format === undefined || judgeOf(format)(value))
  );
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

function heldRest(part: ObjectPart, context: Context): 'closed' | 'dropped' | undefined {
  if (!context.together) {
    return undefined;
  }
  if (part.rest === 'dropped') {
    return 'dropped';
  }
  return isClosed(part.rest) ? 'closed' : undefined;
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
  for (const { pattern, shape } of part.patterns ?? []) {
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
    if (fillsAbsence(shape, context)) {
      const filled = child(shape, name, ABSENT, context, gathered);
      if (filled.present) {
        produced[name] = filled.value;
      }
    } else if (presence === 'required') {
      gathered.refused = true;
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
  const held = heldRest(part, context);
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
  const matched: number[] = [];
  value.forEach((item, index) => {
    const outcome = apply(
      contains.shape,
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
  return within(matched.length, contains) ? matched : undefined;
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
    return part !== undefined && (part === 'any' || number(part, value)) ? accept(same) : REFUSED;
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

/** A key no side of a Zod intersection accounts for: refused, dropped or kept. */
function settleHeld(sides: readonly Notes[], notes: Notes, produced: Given): Outcome {
  const held = sides.flatMap((side) => (side.held === undefined ? [] : [side.held]));
  if (held.length === 0 || !produced.present || !isObject(produced.value)) {
    return accept(produced, notes);
  }
  const loose = Object.keys(produced.value).filter((key) => !notes.keys.has(key));
  if (loose.length === 0) {
    return accept(produced, notes);
  }
  if (!held.includes('dropped')) {
    return REFUSED;
  }
  const kept = Object.fromEntries(
    Object.entries(produced.value).filter(([key]) => notes.keys.has(key)),
  );
  return accept(
    { present: true, value: kept },
    { ...notes, keys: new Set(Object.keys(produced.value)) },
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
  const side = { ...context, together: shape.unknownKeys === 'together' };
  let notes = NOTHING;
  let produced: Given | undefined;
  const sides: Notes[] = [];
  for (const branch of shape.of) {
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
  return shape.unknownKeys === 'together'
    ? settleHeld(sides, notes, produced)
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
  return deciding.kind === 'absent'
    ? member === undefined
    : member !== undefined && isConstant(deciding, member);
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

function when(shape: Extract<Shape, { kind: 'when' }>, given: Given, context: Context): Outcome {
  const test = apply(shape.test, given, { ...context, describing: false, together: false });
  const branch = test.accepted ? shape.then : shape.otherwise;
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
  context: Context,
): Outcome {
  const { produced } = over;
  if (!produced.present || !isObject(produced.value)) {
    return over;
  }
  const gathered: Gathered = { below: new Map(over.notes.below), refused: false };
  const value: Record<string, JsonValue> = {};
  for (const [key, member] of Object.entries(produced.value)) {
    if (over.notes.keys.has(key)) {
      value[key] = member;
    } else if (keys !== 'dropped') {
      const through = child(keys, key, { present: true, value: member }, context, gathered);
      value[key] = through.present ? through.value : member;
    }
  }
  if (gathered.refused) {
    return REFUSED;
  }
  const every = new Set(Object.keys(produced.value));
  return accept({ present: true, value }, { ...over.notes, keys: every, below: gathered.below });
}

function restOf(
  shape: Extract<Shape, { kind: 'rest-of' }>,
  given: Given,
  context: Context,
): Outcome {
  const side = { ...context, together: false };
  let outcome = apply(shape.over, given, side);
  if (outcome.accepted && shape.keys !== undefined) {
    outcome = restKeys(outcome, shape.keys, side);
  }
  if (outcome.accepted && shape.items !== undefined) {
    outcome = restItems(outcome, shape.items, side);
  }
  return outcome;
}

function absentBecomes(
  shape: Extract<Shape, { kind: 'absent-becomes' }>,
  given: Given,
  context: Context,
): Outcome {
  if (given.present) {
    return apply(shape.of, given, context);
  }
  const value = jsonOf(shape.value);
  if (!value.ok) {
    throw new Error('a default holds a number that no JavaScript number stands for');
  }
  const filled: Given = { present: true, value: value.value };
  return shape.checked ? apply(shape.of, filled, context) : accept(filled);
}

function present(shape: Shape, value: JsonValue, context: Context): Outcome {
  const given: Given = { present: true, value };
  switch (shape.kind) {
    case 'every':
      return accept(given);
    case 'none':
      return REFUSED;
    case 'by-kind':
      return byKind(shape.kinds, value, context);
    case 'values':
      return shape.values.some((stated) => isConstant(stated, value)) ? accept(given) : REFUSED;
    case 'all':
      return all(shape, given, context);
    case 'some':
    case 'one':
      return unordered(shape, given, context);
    case 'first':
      return accepting(shape.of, given, context)[0] ?? REFUSED;
    case 'by-key':
      return byKey(shape, value, context);
    case 'not':
      return apply(shape.of, given, { ...context, describing: false, together: false }).accepted
        ? REFUSED
        : accept(given);
    case 'when':
      return when(shape, given, context);
    case 'rest-of':
      return restOf(shape, given, context);
    case 'reference':
    case 'reference-in-scope':
    case 'absent-becomes':
    case 'said':
      return through(shape, given, context);
  }
}

/** What is said of a shape is heard where the shape accepts. It changes no answer. */
function saidOf({ said, of }: Saying, given: Given, context: Context): Outcome {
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

/** The nodes that pass a value, or an absence, to another shape. */
function through(
  shape: Extract<Shape, { kind: 'reference' | 'reference-in-scope' | 'absent-becomes' | 'said' }>,
  given: Given,
  context: Context,
): Outcome {
  switch (shape.kind) {
    case 'reference':
      return follow(shape.edge, undefined, given, context);
    case 'reference-in-scope':
      return follow(shape.edge, inScope(shape.anchor, context), given, context);
    case 'absent-becomes':
      return absentBecomes(shape, given, context);
    case 'said':
      return saidOf(shape, given, context);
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
