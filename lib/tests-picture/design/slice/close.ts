/**
 * The closures Castr's profile supplies: an object whose source states no policy for
 * unknown keys is read as closed (SPEC-P-1).
 *
 * The reader keeps such an object apart from one its source closes. This closes it and says
 * where. Until then the writers of Zod, types and JSON Schema refuse it, and the writer of
 * OpenAPI leaves the policy unstated, as the source did. An object described by several
 * shapes at once, as beside a choice, is closed over the keys of all of them and not shape
 * by shape, so there one of three answers is given:
 *
 * - as it stands: another shape that must hold too already accounts for every key, so the
 *   object is left as it was and is no place where Castr closed anything;
 * - by rewriting: each branch of the choice is closed, where that decides every value as
 *   closing the whole would;
 * - refused: no such rewriting is known. Closing it would change what its source accepts.
 */

import { isDeepStrictEqual } from 'node:util';

import { NONE, object } from '../build.js';
import type { ArrayPart, ByKind, DefinitionId, ObjectPart, Shape, Step } from '../model.js';
import { definitionAt } from '../root.js';
import type { Defined, Root, RootCarried } from '../root.js';

import { accountsForKeys, canCloseAlone, isToldApart } from './branches.js';
import type { Look } from './branches.js';
import { allOf, mapped, notYetBuilt, within } from './write/refusal.js';
import type { ModelPlace, Written } from './write/refusal.js';

interface Closed {
  readonly root: Root;
  /** Each object a closure was supplied for. */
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
  { readonly kind: 'all' | 'some' | 'one' | 'first' | 'not' | 'when' | 'rest-of' }
>;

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

/** One walk of a document, given the answers known for definitions that compositions reach. */
class Closer {
  readonly places: ModelPlace[] = [];
  readonly refusals: Written<never>[] = [];
  /** The answers given, and what this walk made of them. One not here stands alone. */
  readonly reached: Map<Defined<'shape'>, Answer>;
  readonly #root: Root;
  readonly #look: Look;

  constructor(root: Root, reached: ReadonlyMap<Defined<'shape'>, Answer>) {
    this.#root = root;
    this.#look = (to) => definitionAt(root, 'shape', to)?.is;
    this.reached = new Map(reached);
  }

  /** Every place a document holds a shape: its definitions, and what carries a value. */
  close(): Root {
    const { definitions } = this.#root;
    return {
      ...this.#root,
      definitions: {
        ...definitions,
        shape: definitions.shape.map((one) => ({
          ...one,
          is: this.#shape(one.is, {
            at: { definition: one.id, steps: [] },
            answer: this.reached.get(one) ?? ALONE,
          }),
        })),
        parameter: definitions.parameter.map((one) => ({
          ...one,
          is: { ...one.is, carried: this.#carried(one.is.carried, one.id) },
        })),
        header: definitions.header.map((one) => ({
          ...one,
          is: { ...one.is, carried: this.#carried(one.is.carried, one.id) },
        })),
        media: definitions.media.map(({ is, ...one }) => ({
          ...one,
          is: {
            ...is,
            ...(is.whole && { whole: this.#held(is.whole, one.id) }),
            ...(is.each && { each: this.#held(is.each, one.id) }),
          },
        })),
      },
    };
  }

  #held(shape: Shape, definition: DefinitionId): Shape {
    return this.#shape(shape, { at: { definition, steps: [] }, answer: ALONE });
  }

  #carried(carried: RootCarried, definition: DefinitionId): RootCarried {
    return carried.by === 'shape'
      ? { ...carried, shape: this.#held(carried.shape, definition) }
      : carried;
  }

  #shape(shape: Shape, here: Here): Shape {
    switch (shape.kind) {
      case 'every':
      case 'none':
      case 'values':
        return shape;
      case 'by-kind':
        return { ...shape, kinds: this.#kinds(shape.kinds, here) };
      case 'reference':
      case 'reference-in-scope':
        if (shape.edge.target.state === 'resolved') {
          this.#reach(shape.edge.target.to, here.answer);
        }
        return shape;
      case 'said':
      case 'absent-becomes':
        return { ...shape, of: this.#shape(shape.of, here) };
      default:
        return this.#composition(shape, here);
    }
  }

  #reach(to: DefinitionId, answer: Answer): void {
    const definition = definitionAt(this.#root, 'shape', to);
    if (definition !== undefined) {
      this.reached.set(definition, both(this.reached.get(definition) ?? ALONE, answer));
    }
  }

  #composition(shape: Composition, here: Here): Shape {
    switch (shape.kind) {
      case 'not':
        return { ...shape, of: this.#shape(shape.of, beside(here, REFUSED, { step: 'negated' })) };
      case 'when': {
        const { test, then, otherwise } = shape;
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
        const { over, keys, items } = shape;
        return {
          ...shape,
          over: this.#shape(over, beside(here, keys === undefined ? REFUSED : AS_IT_STANDS)),
          ...(keys && {
            keys: keys === 'dropped' ? keys : this.#shape(keys, beside(here, REFUSED)),
          }),
          ...(items && { items: this.#shape(items, beside(here, REFUSED)) }),
        };
      }
      case 'all':
        return this.#branches(shape, here, this.#conjuncts(shape, here.answer));
      default:
        return this.#branches(shape, here, this.#choices(shape, here.answer));
    }
  }

  #branches<S extends Conjunction | Choice>(
    shape: S,
    here: Here,
    answerOf: (branch: Shape, index: number) => Answer,
  ): S {
    return {
      ...shape,
      of: shape.of.map((branch, index) =>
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
    const says = shape.of.filter((branch) => !isDeepStrictEqual(branch, ANY_OBJECT));
    const [only, ...others] = says;
    if (only !== undefined && others.length === 0) {
      const wrapper = accountsForKeys(only, this.#look, true) ? AS_IT_STANDS : REFUSED;
      return (branch) => (branch === only ? answer : wrapper);
    }
    const isAccounted = answer.own === 'leave' || accountsForKeys(shape, this.#look, false);
    return () => (isAccounted ? AS_IT_STANDS : REFUSED);
  }

  /** The branches of a choice, each answered by how it stands among the others. */
  #choices({ kind, of }: Choice, answer: Answer): (branch: Shape, index: number) => Answer {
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

  #kinds(kinds: ByKind, here: Here): ByKind {
    const { object, array } = kinds;
    return {
      ...kinds,
      ...(object && { object: object === 'any' ? object : this.#object(object, here) }),
      ...(array && { array: array === 'any' ? array : this.#array(array, here) }),
    };
  }

  /** A pattern's keys may be a field's too, so what it holds is not closed alone. */
  #object(part: ObjectPart, here: Here): ObjectPart {
    const { fields, patterns, names } = part;
    return {
      ...part,
      rest: this.#rest(part.rest, here),
      ...(fields && {
        fields: new Map(
          [...fields].map(([name, field]) => [
            name,
            { ...field, shape: this.#shape(field.shape, into(here, { step: 'field', name })) },
          ]),
        ),
      }),
      ...(patterns && {
        patterns: patterns.map((one) => ({
          ...one,
          shape: this.#shape(one.shape, beside(here, REFUSED)),
        })),
      }),
      ...(names && { names: this.#shape(names, beside(here, REFUSED)) }),
    };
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
      const why = 'closing it alone may change what the shapes beside it decide';
      this.refusals.push(notYetBuilt(here.at, 'closing an object beside a choice', why));
      return rest;
    }
    this.places.push(here.at);
    return NONE;
  }

  #array(part: ArrayPart, here: Here): ArrayPart {
    const { positions, after, contains } = part;
    return {
      ...part,
      ...(positions && {
        positions: positions.map((shape, index) =>
          this.#shape(shape, into(here, { step: 'position', index })),
        ),
      }),
      after: after === 'unstated' ? after : this.#shape(after, into(here, { step: 'after' })),
      ...(contains && {
        contains: { ...contains, shape: this.#shape(contains.shape, beside(here, REFUSED)) },
      }),
    };
  }
}

/**
 * A document in which every object that states no policy for unknown keys is closed or has
 * its keys accounted for beside it, and the places where Castr supplied a policy; or a
 * refusal for each object it cannot close.
 */
export function closeObjects(root: Root): Written<Closed> {
  // A definition may be walked before the composition that reaches it, so the walk is made
  // again until it changes no answer it was given. An answer only ever moves to refusal.
  let given: ReadonlyMap<Defined<'shape'>, Answer> = new Map();
  for (;;) {
    const closer = new Closer(root, given);
    const closed = closer.close();
    if (isDeepStrictEqual([...closer.reached.values()], [...given.values()])) {
      const { places, refusals } = closer;
      return mapped(allOf(refusals), () => ({ root: closed, places }));
    }
    given = closer.reached;
  }
}
