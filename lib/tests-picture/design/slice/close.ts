/**
 * The closures Castr's profile supplies: an object whose source states no policy for
 * unknown keys is read as closed (SPEC-P-1).
 *
 * The reader keeps such an object apart from one its source closes. This closes it and says
 * where, in the record of the document. Until then the writers of Zod, types and JSON Schema
 * refuse it, and the writer of OpenAPI leaves the policy unstated, as the source did. An
 * object described by several shapes at once, as beside a choice, is closed over the keys of
 * all of them and not shape by shape, so there one of three answers is given:
 *
 * - as it stands: another shape that must hold too already accounts for every key, so the
 *   object is left as it was and is no place where Castr closed anything;
 * - by rewriting: each branch of the choice is closed, where that decides every value as
 *   closing the whole would;
 * - refused: no such rewriting is known. Closing it would change what its source accepts.
 */

import { isDeepStrictEqual } from 'node:util';

import { NONE, object } from '../build.js';
import type { Carried } from '../boundary.js';
import type {
  ArrayPart,
  ByKey,
  ByKind,
  DefinitionId,
  Edge,
  Field,
  HavingOne,
  MatchedKeys,
  ObjectPart,
  Shape,
  Step,
  Tested,
} from '../model.js';
import { nothingElse } from '../nothing-else.js';
import { definitionAt, isPart } from '../root.js';
import type { Defined, Root } from '../root.js';
import type { AtLeastOne } from '../types/at-least-one.js';
import { defaulting, eachOf, resolvedIn, saying, withContent } from '../shapes.js';

import { accountsForKeys, canCloseAlone, isToldApart } from './branches.js';
import { carriedByHeader, carriedByParameter } from './carrier.js';
import { lookIn } from './look.js';
import type { Look } from './look.js';
import type { Result } from './result.js';
import type { Because, RefusalOf } from './refusal.js';
import { allOf, mapped, within } from './write/refusal.js';
import type { ModelPlace } from './write/refusal.js';

/** An object that cannot be closed, or not yet. */
export type CloseRefusal = RefusalOf<'close', 'NOT-YET-BUILT', ModelPlace, Because<string>>;

type Closing<T> = Result<T, AtLeastOne<CloseRefusal>>;

interface Closed {
  readonly root: Root;
  /** Each object this closing supplied a policy for. The root's record has those of any before. */
  readonly places: readonly ModelPlace[];
}

/**
 * What to do with an object that states no policy: the object a shape itself describes, and
 * any inside that one. The shapes around it decide, where they describe the same value.
 */
interface Answer {
  readonly own: 'close' | 'leave' | 'refuse';
  readonly inside: 'close' | 'refuse';
}

/** Nothing else describes the value. */
const ALONE: Answer = { own: 'close', inside: 'close' };
/** This object can be closed. Another shape may describe what is inside it too. */
const ITSELF: Answer = { own: 'close', inside: 'refuse' };
const AS_IT_STANDS: Answer = { own: 'leave', inside: 'refuse' };
const REFUSED: Answer = { own: 'refuse', inside: 'refuse' };

interface Here {
  readonly at: ModelPlace;
  readonly answer: Answer;
}

/** `type: object` and no more, which beside another shape only says the value is an object. */
const ANY_OBJECT = object({});

type Composition = Extract<
  Shape,
  { readonly kind: 'all' | 'some' | 'one' | 'first' | 'by-key' | 'not' | 'when' | 'rest-of' }
>;

type Counted = NonNullable<ArrayPart['contains']>;
type Conjunction = Extract<Shape, { readonly kind: 'all' }>;
type Choice = Extract<Shape, { readonly kind: 'some' | 'one' | 'first' }>;

function into(here: Here, step: Step): Here {
  const { inside } = here.answer;
  return { at: within(here.at, step), answer: { own: inside, inside } };
}

function beside(here: Here, answer: Answer, ...steps: readonly Step[]): Here {
  return { at: within(here.at, ...steps), answer };
}

/**
 * One answer for a definition reached in several ways. It is written once, so it is left
 * unclosed for one use only by refusing it.
 */
function both(one: Answer, other: Answer): Answer {
  return {
    own: one.own === 'close' && other.own === 'close' ? 'close' : 'refuse',
    inside: one.inside === 'close' && other.inside === 'close' ? 'close' : 'refuse',
  };
}

type Answers = ReadonlyMap<Defined<'shape'>, Answer>;

/** Says that a definition is reached, and how it is to be answered there. */
type Reach = (definition: Defined<'shape'>, answer: Answer) => void;

/** Closes a document, or a definition of it, by the answers known for its definitions. */
class Closer {
  readonly places: ModelPlace[] = [];
  readonly refusals: Closing<never>[] = [];
  /** The answers of definitions. One not here stands alone. */
  readonly #answers: Answers;
  readonly #reach: Reach;
  readonly #root: Root;
  readonly #look: Look;

  constructor(root: Root, answers: Answers, reach: Reach) {
    this.#root = root;
    this.#look = lookIn(root);
    this.#answers = answers;
    this.#reach = reach;
  }

  /** Every place a document holds a shape: its definitions, and what carries a value. */
  close(): Root {
    const { definitions } = this.#root;
    return {
      ...this.#root,
      definitions: {
        ...definitions,
        shape: definitions.shape.map((one) => ({ ...one, is: this.named(one) })),
        parameter: definitions.parameter.map((one) =>
          isPart(one)
            ? {
                ...one,
                is: { ...one.is, carried: this.#carried(carriedByParameter(one), one.id) },
              }
            : one,
        ),
        header: definitions.header.map((one) =>
          isPart(one)
            ? { ...one, is: { ...one.is, carried: this.#carried(carriedByHeader(one), one.id) } }
            : one,
        ),
        media: definitions.media.map((one) => ({ ...one, is: this.#media(one) })),
      },
    };
  }

  /** The shape of a definition, by the answer known for it. */
  named(definition: Defined<'shape'>): Shape {
    const at: ModelPlace = { definition: definition.id, steps: [] };
    return this.#shape(definition.is, { at, answer: this.#answers.get(definition) ?? ALONE });
  }

  #media({ is, id }: Defined<'media'>): Defined<'media'>['is'] {
    const {
      whole,
      each,
      encodings: _encodings,
      example: _example,
      examples: _examples,
      extensions: _e,
      ...left
    } = is;
    nothingElse(left);
    return {
      ...is,
      ...(whole && { whole: this.#held(whole, id) }),
      ...(each && { each: this.#held(each, id, { step: 'each' }) }),
    };
  }

  #held(shape: Shape, definition: DefinitionId, ...steps: readonly Step[]): Shape {
    return this.#shape(shape, { at: { definition, steps }, answer: ALONE });
  }

  #carried(carried: Carried, definition: DefinitionId): Carried {
    if (carried.by === 'media') {
      return carried;
    }
    const { by: _by, shape, styled: _styled, ...left } = carried;
    nothingElse(left);
    return { ...carried, shape: this.#held(shape, definition) };
  }

  #shape(shape: Shape, here: Here): Shape {
    switch (shape.kind) {
      case 'every':
      case 'none': {
        const { kind: _kind, ...left } = shape;
        nothingElse(left);
        return shape;
      }
      case 'values': {
        const { kind: _kind, values: _values, ...left } = shape;
        nothingElse(left);
        return shape;
      }
      case 'by-kind': {
        const { kind, kinds, ...left } = shape;
        nothingElse(left);
        return { kind, kinds: this.#kinds(kinds, here) };
      }
      case 'reference': {
        const { kind: _kind, edge, ...left } = shape;
        nothingElse(left);
        this.#refer(edge, here.answer);
        return shape;
      }
      case 'reference-in-scope': {
        const { kind: _kind, anchor: _anchor, edge, ...left } = shape;
        nothingElse(left);
        this.#refer(edge, here.answer);
        return shape;
      }
      // What is in a piece is a text, and no object has one.
      case 'template': {
        const { pieces: _pieces, kind: _kind, ...left } = shape;
        nothingElse(left);
        return shape;
      }
      case 'tested':
        return this.#tested(shape, here);
      case 'said': {
        const { kind: _kind, said, of, ...left } = shape;
        nothingElse(left);
        // What a string holds is a value of its own, beside which nothing else describes it.
        return saying(
          withContent(said, (held) => this.#shape(held, beside(here, ALONE, { step: 'content' }))),
          this.#shape(of, here),
        );
      }
      case 'absent-becomes': {
        const { kind, of, value, checked, ...left } = shape;
        nothingElse(left);
        return defaulting({ kind, value, checked }, this.#shape(of, here));
      }
      case 'all':
      case 'some':
      case 'one':
      case 'first':
      case 'by-key':
      case 'not':
      case 'when':
      case 'rest-of':
        return this.#composition(shape, here);
    }
  }

  /** A test describes nothing, so an object in it owes no closure and is left as it is. */
  #tested({ kind, of, by, ...left }: Tested, here: Here): Shape {
    nothingElse(left);
    return {
      kind,
      of: this.#shape(of, here),
      by: this.#shape(by, beside(here, AS_IT_STANDS, { step: 'test' })),
    };
  }

  #refer({ target, ...left }: Edge, answer: Answer): void {
    nothingElse(left);
    const to = resolvedIn(target);
    const definition = to && definitionAt(this.#root, 'shape', to);
    if (definition !== undefined) {
      this.#reach(definition, answer);
    }
  }

  #composition(shape: Composition, here: Here): Shape {
    switch (shape.kind) {
      case 'not': {
        const { kind, of, ...left } = shape;
        nothingElse(left);
        return { kind, of: this.#shape(of, beside(here, REFUSED, { step: 'negated' })) };
      }
      case 'when': {
        const { kind: _kind, test, then, otherwise, ...left } = shape;
        nothingElse(left);
        return {
          ...shape,
          test: this.#shape(test, beside(here, REFUSED, { step: 'test' })),
          ...(then && { then: this.#shape(then, beside(here, REFUSED, { step: 'then' })) }),
          ...(otherwise && {
            otherwise: this.#shape(otherwise, beside(here, REFUSED, { step: 'otherwise' })),
          }),
        };
      }
      case 'rest-of': {
        const { kind: _kind, over, keys, items, ...left } = shape;
        nothingElse(left);
        return {
          ...shape,
          over: this.#shape(
            over,
            beside(here, keys === undefined ? REFUSED : AS_IT_STANDS, { step: 'over' }),
          ),
          ...(keys && {
            keys:
              keys === 'dropped'
                ? keys
                : this.#shape(keys, beside(here, REFUSED, { step: 'keys' })),
          }),
          ...(items && { items: this.#shape(items, beside(here, REFUSED, { step: 'items' })) }),
        };
      }
      case 'all':
        return this.#branches(shape, here, this.#conjuncts(shape, here.answer));
      case 'some':
      case 'one':
      case 'first':
        return this.#branches(shape, here, this.#choices(shape, here.answer));
      case 'by-key':
        return this.#byKey(shape, here);
    }
  }

  /** The branch the key chooses decides alone, so each is answered as the choice itself is. */
  #byKey({ kind, key, branches, otherwise, ...left }: ByKey, here: Here): ByKey {
    nothingElse(left);
    const answer = otherwise === 'refuse' ? here.answer : REFUSED;
    return {
      kind,
      key,
      branches: eachOf(branches, ({ on, shape, ...others }, index) => {
        nothingElse(others);
        return { on, shape: this.#shape(shape, beside(here, answer, { step: 'branch', index })) };
      }),
      otherwise,
    };
  }

  #branches<S extends Conjunction | Choice>(
    shape: S,
    here: Here,
    answerOf: (branch: Shape, index: number) => Answer,
  ): S {
    return {
      ...shape,
      of: eachOf(shape.of, (branch, index) =>
        this.#shape(branch, beside(here, answerOf(branch, index), { step: 'branch', index })),
      ),
    };
  }

  /**
   * Shapes that must all hold. Beside `type: object` and no more, one shape is answered as
   * it would be alone; nothing is then owed for `type: object`, if that shape will account
   * for every key. Of any others, all are left where one accounts for every key.
   */
  #conjuncts(shape: Conjunction, answer: Answer): (branch: Shape) => Answer {
    const { kind: _kind, of, unknownKeys: _unknownKeys, ...left } = shape;
    nothingElse(left);
    const says = of.filter((branch) => !isDeepStrictEqual(branch, ANY_OBJECT));
    const [only, ...others] = says;
    if (only !== undefined && others.length === 0) {
      const wrapper = accountsForKeys(only, this.#look, true) ? AS_IT_STANDS : REFUSED;
      return (branch) => (branch === only ? answer : wrapper);
    }
    const isAccounted = answer.own === 'leave' || accountsForKeys(shape, this.#look, false);
    return () => (isAccounted ? AS_IT_STANDS : REFUSED);
  }

  /** The branches of a choice, each answered by how it stands among the others. */
  #choices(
    { kind, of, ...left }: Choice,
    answer: Answer,
  ): (branch: Shape, index: number) => Answer {
    nothingElse(left);
    if (answer.own === 'leave') {
      return () => AS_IT_STANDS;
    }
    if (kind === 'first' || answer.own === 'refuse' || answer.inside === 'refuse') {
      return () => REFUSED;
    }
    return (branch, index) => {
      const others = of.filter((_other, position) => position !== index);
      if (isToldApart(branch, others, this.#look)) {
        return ALONE;
      }
      return canCloseAlone(kind, branch, others, this.#look) ? ITSELF : REFUSED;
    };
  }

  #kinds(kinds: HavingOne<ByKind>, here: Here): HavingOne<ByKind> {
    const { object, array, null: _n, boolean: _b, number: _d, string: _s, ...left } = kinds;
    nothingElse(left);
    return {
      ...kinds,
      ...(object && { object: object === 'any' ? object : this.#object(object, here) }),
      ...(array && { array: array === 'any' ? array : this.#array(array, here) }),
    };
  }

  /** A pattern's keys may be a field's too, so what it holds is not closed alone. */
  #object(part: ObjectPart, here: Here): ObjectPart {
    const { fields, patterns, names, rest, required: _required, count: _count, ...left } = part;
    nothingElse(left);
    return {
      ...part,
      rest: this.#rest(rest, here),
      ...(fields && {
        fields: new Map(
          [...fields].map(([name, field]) => [
            name,
            this.#field(field, into(here, { step: 'field', name })),
          ]),
        ),
      }),
      ...(patterns && {
        patterns: patterns.map((one, index) => this.#matched(one, index, here)),
      }),
      ...(names && { names: this.#shape(names, beside(here, REFUSED, { step: 'names' })) }),
    };
  }

  #matched(one: MatchedKeys, index: number, here: Here): MatchedKeys {
    const held = (shape: Shape): Shape =>
      this.#shape(shape, beside(here, REFUSED, { step: 'pattern', index }));
    if ('pattern' in one) {
      const { pattern, shape, ...left } = one;
      nothingElse(left);
      return { pattern, shape: held(shape) };
    }
    const { keys, shape, ...left } = one;
    nothingElse(left);
    const test = this.#shape(keys, beside(here, REFUSED, { step: 'pattern-keys', index }));
    return { keys: test, shape: held(shape) };
  }

  #field({ presence, shape, ...left }: Field, here: Here): Field {
    nothingElse(left);
    return { presence, shape: this.#shape(shape, here) };
  }

  #rest(rest: ObjectPart['rest'], here: Here): ObjectPart['rest'] {
    if (rest === 'dropped') {
      return rest;
    }
    if (rest !== 'unstated') {
      return this.#shape(rest, into(here, { step: 'rest' }));
    }
    if (here.answer.own === 'leave') {
      return rest;
    }
    if (here.answer.own === 'refuse') {
      const why = {
        of: 'closing an object beside a choice',
        because: 'closing it alone may change what the shapes beside it decide',
      };
      this.refusals.push({
        ok: false,
        error: [{ stage: 'close', kind: 'NOT-YET-BUILT', at: here.at, why }],
      });
      return rest;
    }
    this.places.push(here.at);
    return NONE;
  }

  #array(part: ArrayPart, here: Here): ArrayPart {
    const { positions, after, contains, length: _length, distinct: _distinct, ...left } = part;
    nothingElse(left);
    return {
      ...part,
      ...(positions && {
        positions: positions.map((shape, index) =>
          this.#shape(shape, into(here, { step: 'position', index })),
        ),
      }),
      after: after === 'unstated' ? after : this.#shape(after, into(here, { step: 'after' })),
      ...(contains && { contains: this.#contains(contains, here) }),
    };
  }

  #contains(contains: Counted, here: Here): Counted {
    const { shape, least: _least, most: _most, ...left } = contains;
    nothingElse(left);
    return { ...contains, shape: this.#shape(shape, beside(here, REFUSED, { step: 'contains' })) };
  }
}

/**
 * The answer for each definition that a composition reaches, however many ways lead to it.
 *
 * A definition may be walked before the composition that reaches it, so it is walked again
 * whenever its answer changes, and no other is. An answer only ever moves to refusal, so
 * none changes more than twice.
 */
function answersIn(root: Root): Answers {
  const answers = new Map<Defined<'shape'>, Answer>();
  const due = new Set<Defined<'shape'>>();
  const closer = new Closer(root, answers, (definition, answer) => {
    const before = answers.get(definition) ?? ALONE;
    const after = both(before, answer);
    if (after.own !== before.own || after.inside !== before.inside) {
      answers.set(definition, after);
      due.add(definition);
    }
  });
  closer.close();
  // What is added to a set while it is gone through is met too.
  for (const definition of due) {
    due.delete(definition);
    closer.named(definition);
  }
  return answers;
}

/**
 * A document in which every object that states no policy for unknown keys is closed or has
 * its keys accounted for beside it, and the places where Castr supplied a policy; or a
 * refusal for each object it cannot close.
 */
export function closeObjects(root: Root): Closing<Closed> {
  const closer = new Closer(root, answersIn(root), () => undefined);
  const closed = closer.close();
  const { places, refusals } = closer;
  const { record } = root;
  const supplied = places.map(({ definition, steps }) => ({ in: definition, steps }));
  return mapped(allOf(refusals), () => ({
    root: { ...closed, record: { ...record, closed: [...record.closed, ...supplied] } },
    places,
  }));
}
