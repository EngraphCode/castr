/**
 * Whether adding a property changes an answer that nobody asked to change.
 *
 * To accept more is safe in most places: a value accepted before is accepted still. It is
 * not safe where one shape is accepted because another refuses, as in a choice of exactly
 * one, which refuses what two branches accept. So every place the edit reaches, by whatever
 * references, is gone through, and each is shown safe or is a reason to refuse.
 *
 * A choice is safe by one of two proofs. Either no value is accepted by both of two
 * branches. Or the edit does one thing to both of them: each refused every value with the
 * property, and now takes a value with it where it took that value without it. Two such
 * branches both match only where both did before.
 */

import { isDeepStrictEqual } from 'node:util';

import { object } from '../../build.js';
import type { Field, MatchedKeys, ObjectPart, Piece, Shape, Step } from '../../model.js';
import { nothingElse } from '../../nothing-else.js';
import { resolvedIn } from '../../shapes.js';
import { definitionAt, partsOf } from '../../root.js';
import type { Defined, Root } from '../../root.js';
import { lookIn } from '../look.js';
import { within } from '../write/refusal.js';
import type { ModelPlace } from '../write/refusal.js';

import { carriedByHeader, carriedByParameter } from '../carrier.js';
import { areApart, isClosed } from './apart.js';
import type { Documents } from './apart.js';
import { placeOf } from './edited.js';
import type { Reason } from './refusal.js';

/** `type: object` and no more, which beside another shape only says the value is an object. */
export const ANY_OBJECT = object({});

/** What an edit made: both documents, and each object part that has the property now. */
interface Addition {
  readonly before: Root;
  readonly after: Root;
  readonly name: string;
  readonly field: Field;
  readonly parts: ReadonlySet<ObjectPart>;
}

/** A shape inside another, and the steps to it. */
interface Inner {
  readonly shape: Shape;
  readonly steps: readonly Step[];
  /** Where it is put to another use than to accept a value, what that use is. */
  readonly use?: string;
}

function innerOfBranch(shape: Shape, index: number): Inner {
  return { shape, steps: [{ step: 'branch', index }] };
}

/** Every shape a shape holds. A new kind of shape does not compile until it is here. */
function innerOf(shape: Shape): readonly Inner[] {
  switch (shape.kind) {
    case 'every':
    case 'none': {
      const { kind: _kind, ...left } = shape;
      nothingElse(left);
      return [];
    }
    case 'values': {
      const { kind: _kind, values: _values, ...left } = shape;
      nothingElse(left);
      return [];
    }
    case 'reference': {
      const { kind: _kind, edge: _edge, ...left } = shape;
      nothingElse(left);
      return [];
    }
    case 'reference-in-scope': {
      const { kind: _kind, anchor: _anchor, edge: _edge, ...left } = shape;
      nothingElse(left);
      return [];
    }
    case 'by-kind': {
      const { kind: _kind, kinds, ...others } = shape;
      nothingElse(others);
      const { object: part, array, null: _n, boolean: _b, number: _d, string: _s, ...left } = kinds;
      nothingElse(left);
      return [
        ...(part === undefined || part === 'any' ? [] : innerOfObject(part)),
        ...(array === undefined || array === 'any' ? [] : innerOfArray(array)),
      ];
    }
    case 'all': {
      const { kind: _kind, of, unknownKeys: _unknownKeys, ...left } = shape;
      nothingElse(left);
      return of.map(innerOfBranch);
    }
    case 'some':
    case 'one':
    case 'first': {
      const { kind: _kind, of, ...left } = shape;
      nothingElse(left);
      return of.map(innerOfBranch);
    }
    case 'by-key': {
      const { kind: _kind, key: _key, branches, otherwise: _otherwise, ...left } = shape;
      nothingElse(left);
      return branches.map((branch, index) => {
        const { on: _on, shape: inner, ...others } = branch;
        nothingElse(others);
        return { ...innerOfBranch(inner, index), use: 'a property of a choice decided by a key' };
      });
    }
    case 'template': {
      const { kind: _kind, pieces, ...left } = shape;
      nothingElse(left);
      return pieces.flatMap(innerOfPiece);
    }
    case 'tested': {
      const { kind: _kind, of, by, ...left } = shape;
      nothingElse(left);
      return [
        { shape: of, steps: [] },
        { shape: by, steps: [{ step: 'test' }], use: 'a property of a test' },
      ];
    }
    case 'said': {
      // The shape of a string's content is said and decides nothing, so an edit of it changes no answer.
      const { kind: _kind, said: _said, of, ...left } = shape;
      nothingElse(left);
      return [{ shape: of, steps: [] }];
    }
    case 'absent-becomes': {
      const { kind: _kind, of, value: _value, checked: _checked, ...left } = shape;
      nothingElse(left);
      return [{ shape: of, steps: [], use: 'a property of what has a default' }];
    }
    case 'not': {
      const { kind: _kind, of, ...left } = shape;
      nothingElse(left);
      return [{ shape: of, steps: [{ step: 'negated' }], use: 'a property of a negation' }];
    }
    case 'when': {
      const { kind: _kind, test, then, otherwise, ...left } = shape;
      nothingElse(left);
      return [
        { shape: test, steps: [{ step: 'test' }], use: 'a property of a condition' },
        ...(then ? [{ shape: then, steps: [{ step: 'then' } as const] }] : []),
        ...(otherwise ? [{ shape: otherwise, steps: [{ step: 'otherwise' } as const] }] : []),
      ];
    }
    case 'rest-of': {
      const { kind: _kind, over, keys, items, ...left } = shape;
      nothingElse(left);
      const use = 'a property under a rule for what is left over';
      return [
        { shape: over, steps: [{ step: 'over' }], use },
        ...(keys && keys !== 'dropped'
          ? [{ shape: keys, steps: [{ step: 'keys' } as const], use }]
          : []),
        ...(items ? [{ shape: items, steps: [{ step: 'items' } as const], use }] : []),
      ];
    }
  }
}

function innerOfPiece(piece: Piece, index: number): readonly Inner[] {
  if (piece.piece === 'text') {
    return [];
  }
  const { piece: _piece, shape, presence: _presence, ...left } = piece;
  nothingElse(left);
  return [{ shape, steps: [{ step: 'position', index }], use: 'a property of a piece of a text' }];
}

function innerOfField(name: string, field: Field): Inner {
  const { shape, presence: _presence, ...left } = field;
  nothingElse(left);
  return { shape, steps: [{ step: 'field', name }] };
}

function innerOfMatched(one: MatchedKeys, index: number): readonly Inner[] {
  if ('pattern' in one) {
    const { pattern: _pattern, shape, ...left } = one;
    nothingElse(left);
    return [{ shape, steps: [{ step: 'pattern', index }] }];
  }
  const { keys, shape, ...left } = one;
  nothingElse(left);
  return [
    { shape: keys, steps: [{ step: 'pattern-keys', index }], use: 'a property of a test of keys' },
    { shape, steps: [{ step: 'pattern', index }] },
  ];
}

function innerOfObject(part: ObjectPart): readonly Inner[] {
  const { fields, patterns, names, rest, required: _required, count: _count, ...left } = part;
  nothingElse(left);
  return [
    ...[...(fields ?? [])].map(([name, field]) => innerOfField(name, field)),
    ...(patterns ?? []).flatMap(innerOfMatched),
    ...(names ? [{ shape: names, steps: [{ step: 'names' } as const] }] : []),
    ...(typeof rest === 'object' ? [{ shape: rest, steps: [{ step: 'rest' } as const] }] : []),
  ];
}

type ArrayPart = Exclude<
  NonNullable<Extract<Shape, { readonly kind: 'by-kind' }>['kinds']['array']>,
  'any'
>;

function innerOfArray(part: ArrayPart): readonly Inner[] {
  const { positions, after, contains, length: _length, distinct: _distinct, ...left } = part;
  nothingElse(left);
  return [
    ...(positions ?? []).map((shape, index): Inner => ({
      shape,
      steps: [{ step: 'position', index }],
    })),
    ...(after === 'unstated' ? [] : [{ shape: after, steps: [{ step: 'after' } as const] }]),
    ...(contains ? [innerOfCounted(contains)] : []),
  ];
}

function innerOfCounted(contains: NonNullable<ArrayPart['contains']>): Inner {
  const { shape, least: _least, most: _most, ...left } = contains;
  nothingElse(left);
  return { shape, steps: [{ step: 'contains' }], use: 'a property of items that are counted' };
}

/** One look through a document that has been edited. */
class Answers {
  readonly reasons: Reason[] = [];
  readonly #addition: Addition;
  readonly #documents: Documents;
  /** The named schemas that have the property, or lead to one that has. */
  readonly #reached: ReadonlySet<Defined<'shape'>>;
  readonly #isReached = new Map<Shape, boolean>();
  readonly #isAlike = new Map<Shape, boolean>();

  constructor(addition: Addition) {
    const { before, after, name } = addition;
    this.#addition = addition;
    this.#documents = {
      before: lookIn(before),
      after: lookIn(after),
      added: name,
    };
    this.#reached = this.#reachedSchemas();
  }

  #targetOf(shape: Shape): Defined<'shape'> | undefined {
    if (shape.kind !== 'reference' && shape.kind !== 'reference-in-scope') {
      return undefined;
    }
    const to = resolvedIn(shape.edge.target);
    return to && definitionAt(this.#addition.after, 'shape', to);
  }

  #hasPart(shape: Shape): boolean {
    const part = shape.kind === 'by-kind' ? shape.kinds.object : undefined;
    return part !== undefined && part !== 'any' && this.#addition.parts.has(part);
  }

  #reachedSchemas(): ReadonlySet<Defined<'shape'>> {
    const usersOf = new Map<Defined<'shape'>, Defined<'shape'>[]>();
    const waiting: Defined<'shape'>[] = [];
    for (const one of this.#addition.after.definitions.shape) {
      const inside = [one.is];
      for (let shape = inside.pop(); shape !== undefined; shape = inside.pop()) {
        const target = this.#targetOf(shape);
        if (target !== undefined) {
          usersOf.set(target, [...(usersOf.get(target) ?? []), one]);
        }
        if (this.#hasPart(shape)) {
          waiting.push(one);
        }
        inside.push(...innerOf(shape).map((inner) => inner.shape));
      }
    }
    const reached = new Set<Defined<'shape'>>();
    for (let one = waiting.pop(); one !== undefined; one = waiting.pop()) {
      if (!reached.has(one)) {
        reached.add(one);
        waiting.push(...(usersOf.get(one) ?? []));
      }
    }
    return reached;
  }

  /** Whether the edit changed anything a shape holds or leads to. */
  #reaches(shape: Shape): boolean {
    const known = this.#isReached.get(shape);
    if (known !== undefined) {
      return known;
    }
    const target = this.#targetOf(shape);
    const found =
      (target !== undefined && this.#reached.has(target)) ||
      this.#hasPart(shape) ||
      innerOf(shape).some((inner) => this.#reaches(inner.shape));
    this.#isReached.set(shape, found);
    return found;
  }

  look(shape: Shape, at: ModelPlace): void {
    if (!this.#reaches(shape)) {
      return;
    }
    if (shape.kind === 'reference-in-scope') {
      const of = 'a property of a schema that depends on where it is used';
      this.reasons.push({ kind: 'NOT-YET-BUILT', at, why: { of } });
    }
    if (shape.kind === 'one' || shape.kind === 'first') {
      this.#lookAtChoice(shape.of, at);
    }
    if (shape.kind === 'all') {
      this.#lookAtConjunction(shape, at);
    }
    for (const { shape: inner, steps, use } of innerOf(shape)) {
      const place = within(at, ...steps);
      if (use === undefined) {
        this.look(inner, place);
      } else if (this.#reaches(inner)) {
        this.reasons.push({ kind: 'NOT-YET-BUILT', at: place, why: { of: use } });
      }
    }
  }

  #lookAtChoice(branches: readonly Shape[], at: ModelPlace): void {
    branches.forEach((branch, index) => {
      branches.slice(0, index).forEach((earlier, position) => {
        if (!this.#isSafePair(earlier, branch)) {
          this.reasons.push({ kind: 'MAY-MATCH-TWICE', at, why: { branches: [position, index] } });
        }
      });
    });
  }

  #isSafePair(one: Shape, other: Shape): boolean {
    return (
      (!this.#reaches(one) && !this.#reaches(other)) ||
      (this.#isAlikeIn(one) && this.#isAlikeIn(other)) ||
      areApart(one, other, this.#documents)
    );
  }

  /** A property that is now required must be one that every shape beside it accepts. */
  #lookAtConjunction(shape: Shape, at: ModelPlace): void {
    if (this.#addition.field.presence === 'required' && !this.#isAlikeIn(shape)) {
      const of = 'a required property of one of several shapes that must all hold';
      this.reasons.push({ kind: 'NOT-YET-BUILT', at, why: { of } });
    }
  }

  /**
   * Whether a shape refused every object with the property, and takes one now where it took
   * it without: the second proof. It is so of a shape that takes no object, and of one made
   * of such shapes. A shape that comes back to itself is not seen to be so.
   */
  #isAlikeIn(shape: Shape): boolean {
    const known = this.#isAlike.get(shape);
    if (known !== undefined) {
      return known;
    }
    this.#isAlike.set(shape, false);
    const found = this.#seenAlike(shape);
    this.#isAlike.set(shape, found);
    return found;
  }

  #seenAlike(shape: Shape): boolean {
    switch (shape.kind) {
      case 'none':
      case 'template':
        return true;
      case 'values':
        return shape.values.every(({ kind }) => kind !== 'object' && kind !== 'array');
      case 'said':
        return this.#isAlikeIn(shape.of);
      case 'reference': {
        const target = this.#targetOf(shape);
        return target !== undefined && this.#isAlikeIn(target.is);
      }
      case 'some':
      case 'one':
      case 'first':
        return shape.of.every((branch) => this.#isAlikeIn(branch));
      case 'all': {
        const says = shape.of.filter((branch) => !isDeepStrictEqual(branch, ANY_OBJECT));
        return says.length > 0 && says.every((branch) => this.#isAlikeIn(branch));
      }
      case 'by-kind': {
        const { object: part, array } = shape.kinds;
        return (
          (part === undefined ||
            (part !== 'any' &&
              this.#addition.parts.has(part) &&
              (part.rest === 'unstated' || isClosed(part)))) &&
          (array === undefined || (array !== 'any' && this.#areItemsAlike(array)))
        );
      }
      case 'every':
      case 'by-key':
      case 'tested':
      case 'not':
      case 'when':
      case 'reference-in-scope':
      case 'rest-of':
      case 'absent-becomes':
        return false;
    }
  }

  /** Items told distinct may be so by the property alone. */
  #areItemsAlike(part: ArrayPart): boolean {
    const { positions, contains, distinct, after, length: _length, ...left } = part;
    nothingElse(left);
    return (
      positions === undefined &&
      contains === undefined &&
      distinct === undefined &&
      after !== 'unstated' &&
      this.#isAlikeIn(after)
    );
  }
}

/** Every place where the addition is not seen to leave the other answers as they were. */
export function answersChanged(addition: Addition): readonly Reason[] {
  const answers = new Answers(addition);
  const { shape, media, parameter, header } = addition.after.definitions;
  shape.forEach((one) => {
    answers.look(one.is, placeOf(one));
  });
  media.forEach((one) => {
    const {
      whole,
      each,
      encodings: _c,
      example: _o,
      examples: _e,
      extensions: _x,
      ...left
    } = one.is;
    nothingElse(left);
    if (whole !== undefined) {
      answers.look(whole, placeOf(one));
    }
    if (each !== undefined) {
      answers.look(each, within(placeOf(one), { step: 'each' }));
    }
  });
  const carriers = [
    ...partsOf(parameter).map((one) => ({ at: placeOf(one), carried: carriedByParameter(one) })),
    ...partsOf(header).map((one) => ({ at: placeOf(one), carried: carriedByHeader(one) })),
  ];
  for (const { at, carried } of carriers) {
    if (carried.by === 'shape') {
      const { by: _by, shape: held, styled: _styled, ...left } = carried;
      nothingElse(left);
      answers.look(held, at);
    }
  }
  return answers.reasons;
}
