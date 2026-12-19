/**
 * The canonical rules of the prototype: one meaning written two ways becomes one value.
 *
 * Each rule leaves unchanged, wherever the shape stands, what is accepted, what is
 * produced, which keys and items are accounted for at each place, and whether an object
 * part that describes a value accepted it. The rules do not claim that any two shapes
 * accepting the same values become one value.
 * Nothing said of a shape is lost, and nothing said beside a reference is joined to what is
 * said of its target.
 *
 * The branches of `all`, `some` and `one` have no order (JSON Schema core 10.2), so they are put
 * in one, and those of `first` stay in theirs.
 *
 * A key that must be present is said once: by its field where it has one. So is a bound that
 * a number's format says: by the format. A value is listed once, a number is of one form, and
 * a list, a map or a count that says nothing is absent. A regular expression's flags have no order. The least of `contains` is stated even
 * at 0, where it still accounts for items.
 *
 * A composition of one shape is that shape only where the two answer alike wherever they stand:
 * not where the shape is or may be a default, or an object that settles its own unknown keys
 * (`unwrapped.ts`). A branch that accepts everything goes unless another may produce other than
 * it is given.
 *
 * A node of XML is said only where it is not the one a shape has unsaid, and it stays with the
 * branch it is said of.
 */

import { isDeepStrictEqual } from 'node:util';

import { ANY, EVERY, NONE, STRING } from './build.js';
import { formatInOneForm, patternInOneForm } from './canonical-pattern.js';
import { compare, constantOfOneForm, ofOneForm } from './exact.js';
import type {
  ArrayPart,
  AtLeastOne,
  Bound,
  ByKey,
  ByKind,
  Constant,
  Field,
  MatchedKeys,
  NumberPart,
  ObjectPart,
  Pattern,
  Piece,
  RestShape,
  Shape,
  StringPart,
  Template,
  Tested,
} from './model.js';
import { nothingElse } from './nothing-else.js';
import { NUMBER_FORMATS } from './number-formats.js';
import { inOneOrder } from './order.js';
import { atLeastOne, defaulting, eachOf, ofKinds, sayingInOneForm, withContent } from './shapes.js';
import type { EntryNames } from './types/entry-names.js';
import { answersAsOneOfOne, mayProduceAnother } from './unwrapped.js';
import { saysNode, withoutUnsaidNode } from './xml-node.js';

/** How many characters, items or keys there may be. */
type Range = NonNullable<ArrayPart['length'] & StringPart['length'] & ObjectPart['count']>;

type Said = Extract<Shape, { kind: 'said' }>['said'];

type Counted = NonNullable<ArrayPart['contains']>;

const KINDS = ['null', 'boolean', 'number', 'string', 'array', 'object'] as const;

/** What no key may be, said in a form that is not a closure: a side of an intersection asks it. */
const NOT_ANY: Shape = { kind: 'not', of: EVERY };

/**
 * The shape of the keys left over. Only `none` closes an object, and a Zod intersection holds
 * that back until its sides are joined; another shape that accepts nothing is asked at once.
 */
function leftOver(shape: RestShape): RestShape {
  if (shape === 'dropped') {
    return shape;
  }
  const made = canonical(shape);
  return made.kind === 'none' && shape.kind !== 'none' ? NOT_ANY : made;
}

function field({ presence, shape, ...left }: Field, isRequired: boolean): Field {
  nothingElse(left);
  return { presence: isRequired ? 'required' : presence, shape: canonical(shape) };
}

/** A count that asks for at least none, or for nothing, asks nothing. */
function range(stated: Range | undefined): Range | undefined {
  if (stated === undefined) {
    return undefined;
  }
  const { least, most, ...left } = stated;
  nothingElse(left);
  const made = {
    ...(least === undefined || least === 0n ? {} : { least }),
    ...(most === undefined ? {} : { most }),
  };
  return Object.keys(made).length === 0 ? undefined : made;
}

/** The entries of a list or a map, where it has any. */
function some<Entry>(stated: Iterable<Entry> | undefined): readonly Entry[] | undefined {
  const entries = [...(stated ?? [])];
  return entries.length === 0 ? undefined : entries;
}

/** A shape of keys. A key is a string, so what is said of any other kind of value is of none. */
function ofKeys(shape: Shape): Shape {
  const made = canonical(shape);
  if (made.kind === 'every') {
    return STRING;
  }
  if (made.kind !== 'by-kind') {
    return made;
  }
  const { string } = made.kinds;
  return ofKinds(string === undefined ? {} : { string });
}

/** The one regular expression that a shape of keys states, where it states no more. */
function onlyPattern(keys: Shape): Pattern | undefined {
  const part = keys.kind === 'by-kind' ? keys.kinds.string : undefined;
  if (part === undefined || part === 'any') {
    return undefined;
  }
  const { patterns, length, format, ...left } = part;
  nothingElse(left);
  const isAlone = patterns?.length === 1 && length === undefined && format === undefined;
  return isAlone ? patterns[0] : undefined;
}

/** A shape of keys that states one regular expression and no more is that expression. */
function matchedKeys(one: MatchedKeys): MatchedKeys {
  if ('pattern' in one) {
    const { pattern, shape, ...left } = one;
    nothingElse(left);
    return { pattern: patternInOneForm(pattern), shape: canonical(shape) };
  }
  const { keys: stated, shape: held, ...left } = one;
  nothingElse(left);
  const [keys, shape] = [ofKeys(stated), canonical(held)];
  const pattern = onlyPattern(keys);
  return pattern === undefined ? { keys, shape } : { pattern, shape };
}

function objectPart(part: ObjectPart): ObjectPart {
  const { fields, patterns, required, names, rest: others, count: stated, ...left } = part;
  nothingElse(left);
  const count = range(stated);
  const named = some(fields);
  const matched = some(patterns);
  const apart = new Set([...(required ?? [])].filter((key) => fields?.has(key) !== true));
  return {
    ...(count === undefined ? {} : { count }),
    ...(apart.size === 0 ? {} : { required: apart }),
    ...(named === undefined
      ? {}
      : {
          fields: new Map(
            named.map(([name, one]) => [name, field(one, required?.has(name) === true)]),
          ),
        }),
    ...(matched === undefined
      ? {}
      : {
          patterns: matched.map(matchedKeys),
        }),
    ...(names === undefined ? {} : { names: canonical(names) }),
    rest: others === 'unstated' ? others : leftOver(others),
  };
}

function counted(contains: Counted): Counted {
  const { shape, least, most, ...left } = contains;
  nothingElse(left);
  return { shape: canonical(shape), least, ...(most === undefined ? {} : { most }) };
}

function arrayPart(part: ArrayPart): ArrayPart | 'any' {
  const { positions: stated, after, contains, length: counts, distinct, ...left } = part;
  nothingElse(left);
  const positions = some(stated);
  const length = range(counts);
  const made: ArrayPart = {
    ...(length === undefined ? {} : { length }),
    ...(distinct === undefined ? {} : { distinct }),
    ...(positions === undefined ? {} : { positions: positions.map((one) => canonical(one)) }),
    ...(contains === undefined ? {} : { contains: counted(contains) }),
    after: after === 'unstated' ? 'unstated' : canonical(after),
  };
  // An array part that constrains nothing and accounts for nothing says nothing.
  return isDeepStrictEqual(made, { after: 'unstated' }) ? 'any' : made;
}

function bound({ value, exclusive, ...left }: Bound): Bound {
  nothingElse(left);
  return { value: ofOneForm(value), exclusive };
}

function numberPart(part: NumberPart): NumberPart {
  const { least, most, multipleOf, nearMultipleOf, whole: _whole, format: _format, ...left } = part;
  nothingElse(left);
  return {
    ...part,
    ...(least === undefined ? {} : { least: bound(least) }),
    ...(most === undefined ? {} : { most: bound(most) }),
    ...(multipleOf === undefined ? {} : { multipleOf: ofOneForm(multipleOf) }),
    ...(nearMultipleOf === undefined ? {} : { nearMultipleOf: ofOneForm(nearMultipleOf) }),
  };
}

function stringPart(part: StringPart): StringPart {
  const { length: stated, patterns, format, ...left } = part;
  nothingElse(left);
  const length = range(stated);
  const matched = some(patterns);
  return {
    ...(format === undefined ? {} : { format: formatInOneForm(format) }),
    ...(length === undefined ? {} : { length }),
    ...(matched === undefined ? {} : { patterns: matched.map(patternInOneForm) }),
  };
}

function scalarPart<Part extends object>(part: 'any' | Part): 'any' | Part {
  return part === 'any' || Object.keys(part).length === 0 ? 'any' : part;
}

/** Whether what a format says of a bound leaves nothing for this one to say. */
function isSaidBy(range: Bound, { value, exclusive, ...left }: Bound, side: 1 | -1): boolean {
  nothingElse(left);
  const inside = compare(range.value, value) * side;
  return inside > 0 || (inside === 0 && !exclusive);
}

/** A number part, without what its format says already. */
function withoutItsFormat(part: NumberPart): 'any' | NumberPart {
  if (part.format === undefined) {
    return scalarPart(part);
  }
  const { name, ...left } = part.format;
  nothingElse(left);
  const range = NUMBER_FORMATS[name];
  if (typeof range === 'string') {
    return part;
  }
  const { whole, least, most, ...others } = part;
  return {
    ...others,
    ...(whole === undefined || range.whole === true ? {} : { whole }),
    ...(least === undefined || isSaidBy(range.least, least, 1) ? {} : { least }),
    ...(most === undefined || isSaidBy(range.most, most, -1) ? {} : { most }),
  };
}

function byKind(kinds: ByKind): Shape {
  const { null: _null, boolean: _boolean, number, string, array, object, ...left } = kinds;
  nothingElse(left);
  const made: ByKind = {
    ...kinds,
    ...(number === undefined
      ? {}
      : { number: number === 'any' ? number : withoutItsFormat(numberPart(number)) }),
    ...(string === undefined
      ? {}
      : { string: scalarPart(string === 'any' ? string : stringPart(string)) }),
    ...(array === undefined || array === 'any' ? {} : { array: arrayPart(array) }),
    ...(object === undefined || object === 'any' ? {} : { object: objectPart(object) }),
  };
  return KINDS.every((kind) => made[kind] === 'any') ? EVERY : ofKinds(made);
}

/** Whether these branches are one, and a composition of it says nothing that it does not. */
function isUnwrapped(of: AtLeastOne<Shape>): of is readonly [Shape] {
  return of.length === 1 && !saysNode(of[0]) && answersAsOneOfOne(of[0]);
}

function all(shape: Extract<Shape, { kind: 'all' }>): Shape {
  const { kind: _kind, of: stated, unknownKeys, ...left } = shape;
  nothingElse(left);
  const branches = stated
    .map((branch) => canonical(branch))
    .flatMap((branch) =>
      branch.kind === 'all' && branch.unknownKeys === unknownKeys ? branch.of : [branch],
    );
  const others = branches.filter((branch) => branch.kind !== 'every');
  // A side of a Zod intersection that takes anything takes the keys that another does not know.
  const isFelt =
    others.some(mayProduceAnother) ||
    (unknownKeys === 'together' && !others.every(answersAsOneOfOne));
  const of = atLeastOne(
    inOneOrder(isFelt && others.length < branches.length ? [EVERY, ...others] : others),
  );
  if (of === undefined) {
    return EVERY;
  }
  return isUnwrapped(of) ? of[0] : { ...shape, of };
}

function disjointKinds(branches: readonly Shape[]): ByKind | undefined {
  let merged: ByKind = {};
  for (const branch of branches) {
    if (
      branch.kind !== 'by-kind' ||
      !answersAsOneOfOne(branch) ||
      KINDS.some((kind) => branch.kinds[kind] !== undefined && merged[kind] !== undefined)
    ) {
      return undefined;
    }
    merged = { ...merged, ...branch.kinds };
  }
  return merged;
}

function choice(shape: Extract<Shape, { kind: 'some' | 'one' | 'first' }>): Shape {
  const { kind, of, ...left } = shape;
  nothingElse(left);
  const branches = eachOf(of, canonical);
  if (isUnwrapped(branches)) {
    return branches[0];
  }
  if (kind === 'first') {
    return { kind, of: branches };
  }
  const merged = disjointKinds(branches);
  return merged === undefined ? { kind, of: inOneOrder(branches) } : byKind(merged);
}

/**
 * Each branch is one: which is chosen is not for what they accept to say. The values that choose
 * a branch have no order, and nor have the branches where no other is tried.
 */
function byKey({ kind, key, branches, otherwise, ...left }: ByKey): Shape {
  nothingElse(left);
  const each = eachOf(branches, ({ on, shape, ...others }) => {
    nothingElse(others);
    const deciding = eachOf(on, (one) =>
      one.kind === 'number' ? { ...one, value: ofOneForm(one.value) } : one,
    );
    return { on: inOneOrder(deciding), shape: canonical(shape) };
  });
  const ordered = otherwise === 'refuse' ? inOneOrder(each) : each;
  return { kind, key, branches: ordered, otherwise };
}

function isText(piece: Piece | undefined): piece is Extract<Piece, { readonly piece: 'text' }> {
  return piece?.piece === 'text';
}

/** Texts side by side are one text, and a text of nothing is no piece. */
function piecesOf(pieces: readonly Piece[]): readonly Piece[] {
  const made: Piece[] = [];
  for (const piece of pieces) {
    if (piece.piece === 'value') {
      const { piece: _piece, shape, presence, ...left } = piece;
      nothingElse(left);
      made.push({ piece: 'value', shape: canonical(shape), presence });
      continue;
    }
    const { piece: _piece, text, ...left } = piece;
    nothingElse(left);
    const last = made.at(-1);
    if (isText(last)) {
      made.splice(-1, 1, { piece: 'text', text: `${last.text}${text}` });
    } else if (text !== '') {
      made.push({ piece: 'text', text });
    }
  }
  return made;
}

function template({ kind, pieces, ...left }: Template): Shape {
  nothingElse(left);
  const made = atLeastOne(piecesOf(pieces));
  const [only, ...others] = made ?? [];
  if (made === undefined || (isText(only) && others.length === 0)) {
    const value = isText(only) ? only.text : '';
    return { kind: 'values', values: [{ kind: 'string', value }] };
  }
  return { kind, pieces: made };
}

/**
 * A test that every value passes is none. It stays round words said of what a composition would
 * change, so that other words can be said of the whole.
 */
function tested({ kind, of, by, ...left }: Tested): Shape {
  nothingElse(left);
  const test = canonical(by);
  const held = canonical(of);
  const isNone = test.kind === 'every' && (held.kind !== 'said' || answersAsOneOfOne(held));
  return isNone ? held : { kind, of: held, by: test };
}

/** What a shape says by kind, where it is of that form. */
function kindsOf(shape: Shape): ByKind | undefined {
  if (shape.kind === 'every') {
    return ANY;
  }
  return shape.kind === 'by-kind' ? shape.kinds : undefined;
}

/** A closure over keys, folded into the object part it closes where that changes nothing. */
function foldKeys(over: Shape, keys: RestShape): Shape | undefined {
  const kinds = kindsOf(over);
  if (kinds === undefined) {
    return undefined;
  }
  const part = kinds.object;
  if (part === undefined || (part !== 'any' && part.rest !== 'unstated')) {
    return over;
  }
  const object: ObjectPart = part === 'any' ? { rest: keys } : { ...part, rest: keys };
  return { kind: 'by-kind', kinds: { ...kinds, object } };
}

/** The same for items, only where the array part has no `contains`. */
function foldItems(over: Shape, items: Shape): Shape | undefined {
  const kinds = kindsOf(over);
  if (kinds === undefined) {
    return undefined;
  }
  const part = kinds.array;
  if (part === undefined) {
    return over;
  }
  if (part !== 'any' && part.contains !== undefined) {
    return undefined;
  }
  if (part !== 'any' && part.after !== 'unstated') {
    return over;
  }
  const array: ArrayPart = part === 'any' ? { after: items } : { ...part, after: items };
  return { kind: 'by-kind', kinds: { ...kinds, array } };
}

function restOf(shape: Extract<Shape, { kind: 'rest-of' }>): Shape {
  const { kind: _kind, over: _over, keys: _keys, items: _items, ...left } = shape;
  nothingElse(left);
  let over = canonical(shape.over);
  let keys = shape.keys === undefined ? undefined : leftOver(shape.keys);
  let items = shape.items === undefined ? undefined : canonical(shape.items);
  const withKeys = keys === undefined ? undefined : foldKeys(over, keys);
  if (withKeys !== undefined) {
    over = withKeys;
    keys = undefined;
  }
  const withItems = items === undefined ? undefined : foldItems(over, items);
  if (withItems !== undefined) {
    over = withItems;
    items = undefined;
  }
  if (keys === undefined && items === undefined) {
    return over;
  }
  return {
    kind: 'rest-of',
    over,
    ...(keys === undefined ? {} : { keys }),
    ...(items === undefined ? {} : { items }),
  };
}

function negation(shape: Extract<Shape, { kind: 'not' }>): Shape {
  const { kind: _kind, of: stated, ...left } = shape;
  nothingElse(left);
  const of = canonical(stated);
  if (of.kind === 'every') {
    return NONE;
  }
  return of.kind === 'none' ? EVERY : { kind: 'not', of };
}

function conditional(shape: Extract<Shape, { kind: 'when' }>): Shape {
  const { kind, test, then, otherwise, ...left } = shape;
  nothingElse(left);
  return {
    kind,
    test: canonical(test),
    ...(then === undefined ? {} : { then: canonical(then) }),
    ...(otherwise === undefined ? {} : { otherwise: canonical(otherwise) }),
  };
}

/** The names that say more than a string does, which is called by itself where it has none. */
function namesOf(entries: EntryNames): EntryNames | undefined {
  const names = [...entries]
    .filter(([name, value]) => value.kind !== 'string' || value.value !== name)
    .map(([name, value]): [string, Constant] => [name, constantOfOneForm(value)]);
  return names.length === 0 ? undefined : new Map(names);
}

/** What is said of a shape, its values in one form, and without what is so unsaid. */
function remarks(said: Said): Said {
  const { default: suggested, examples, entryNames, ...words } = said;
  const { title: _title, description: _description, note: _note, more: _more, ...marks } = words;
  const { deprecated: _deprecated, direction: _direction, frozen: _frozen, ...others } = marks;
  const { extensions: _extensions, format: _format, discriminator: _key, ...further } = others;
  const { content: _content, asXml: _asXml, ...left } = further;
  nothingElse(left);
  const names = entryNames && namesOf(entryNames);
  return withContent(
    {
      ...words,
      ...(suggested === undefined ? {} : { default: constantOfOneForm(suggested) }),
      ...(examples === undefined ? {} : { examples: examples.map(constantOfOneForm) }),
      ...(names === undefined ? {} : { entryNames: names }),
    },
    canonical,
  );
}

/** Each value once, where it first stands. */
function listed(shape: Extract<Shape, { kind: 'values' }>): Shape {
  const { kind, values: stated, ...left } = shape;
  nothingElse(left);
  const [first, ...others] = eachOf(stated, constantOfOneForm);
  const values: [Constant, ...Constant[]] = [first];
  for (const one of others) {
    if (!values.some((value) => isDeepStrictEqual(value, one))) {
      values.push(one);
    }
  }
  return { kind, values };
}

function annotated(shape: Extract<Shape, { kind: 'absent-becomes' | 'said' }>): Shape {
  if (shape.kind === 'said') {
    const { kind: _kind, said, of, ...left } = shape;
    nothingElse(left);
    const held = canonical(of);
    return sayingInOneForm(withoutUnsaidNode(remarks(said), held), held);
  }
  const { kind, of, value, checked, ...left } = shape;
  nothingElse(left);
  return defaulting({ kind, value: constantOfOneForm(value), checked }, canonical(of));
}

/**
 * The canonical form of a shape.
 */
export function canonical(shape: Shape): Shape {
  switch (shape.kind) {
    case 'by-kind': {
      const { kind: _kind, kinds, ...left } = shape;
      nothingElse(left);
      return byKind(kinds);
    }
    case 'all':
      return all(shape);
    case 'some':
    case 'one':
    case 'first':
      return choice(shape);
    case 'by-key':
      return byKey(shape);
    case 'template':
      return template(shape);
    case 'tested':
      return tested(shape);
    case 'not':
      return negation(shape);
    case 'values':
      return listed(shape);
    case 'when':
      return conditional(shape);
    case 'rest-of':
      return restOf(shape);
    case 'absent-becomes':
    case 'said':
      return annotated(shape);
    case 'every':
    case 'none':
    case 'reference':
    case 'reference-in-scope':
      return shape;
  }
}
