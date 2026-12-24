/**
 * Where Castr's profile closes an object, and what JSON Schema can write for it.
 *
 * The profile closes an object by value: over the keys every shape that describes one
 * place accounts for. That is not local to any one shape, so a writer cannot read it off
 * the shape in front of it. This module reads it from the model: for each place in a
 * value where an object that states no policy is described, how many shapes describe the
 * place, how they are combined, and whether they all descend from one shape applied
 * there. From that alone it says what JSON Schema can write for the closure, or that it
 * cannot. It takes no fact about the format the model was read from.
 *
 * It does not say what Zod can write: that turns on what the branches of a choice accept,
 * which the counts here do not hold. `slice/close.ts` answers it.
 */

import { isDeepStrictEqual } from 'node:util';

import type { ArrayPart, DefinitionId, Edge, Model, ObjectPart, Shape, Step } from './model.js';
import { resolvedIn } from './shapes.js';

/** A step from a value to a value inside it. */
type Into =
  | { readonly into: 'field'; readonly name: string }
  | { readonly into: 'other-keys' }
  | { readonly into: 'position'; readonly index: number }
  | { readonly into: 'later-items' };

/** One place where the profile supplies a closure. */
export interface SuppliedClosure {
  /** The nearest such place, as steps from the value the entry describes. */
  readonly at: readonly Into[];
  /** How many object parts that state no policy describe the place. */
  readonly parts: number;
  /** Alone, several that must all hold, or some reached through a choice. */
  readonly how: 'alone' | 'together' | 'chosen';
  /** Whether they all descend from one shape applied at the place, or from several. */
  readonly roots: 'one' | 'several';
}

/** A shape of the model, by where it stands in it: two that are equal are still two. */
interface Spot {
  readonly definition: DefinitionId;
  readonly steps: readonly Step[];
  readonly shape: Shape;
}

/** An object part that states no policy, as one of the shapes applied at a place reaches it. */
interface Found {
  readonly part: Spot;
  readonly chosen: boolean;
  readonly root: Spot;
}

interface Here {
  readonly chosen: boolean;
  /** Inside a closure the source states, which accounts for every key. */
  readonly enclosed: boolean;
  readonly root: Spot;
}

/** A place in a value, and every shape applied there by what describes the value round it. */
interface Place {
  readonly at: readonly Into[];
  readonly roots: readonly Spot[];
}

function isSameSpot(one: Spot, other: Spot): boolean {
  return (
    one.shape === other.shape &&
    isDeepStrictEqual(one.definition, other.definition) &&
    isDeepStrictEqual(one.steps, other.steps)
  );
}

function within({ definition, steps }: Spot, shape: Shape, ...more: readonly Step[]): Spot {
  return { definition, steps: [...steps, ...more], shape };
}

/** Goes through the shapes that describe one place, and gathers those applied one step in. */
class Describing {
  readonly found: Found[] = [];
  readonly inside: { readonly step: Into; readonly roots: Spot[] }[] = [];
  readonly #model: Model;
  /** The definitions reached here. Reached again in the same way, one has no more to say. */
  readonly #reached: { readonly to: DefinitionId; readonly by: Here }[] = [];

  constructor(model: Model, roots: readonly Spot[]) {
    this.#model = model;
    for (const root of roots) {
      this.#visit(root, { chosen: false, enclosed: false, root });
    }
  }

  #below(root: Spot, step: Into): void {
    const already = this.inside.find((one) => isDeepStrictEqual(one.step, step));
    if (already === undefined) {
      this.inside.push({ step, roots: [root] });
    } else if (!already.roots.some((one) => isSameSpot(one, root))) {
      already.roots.push(root);
    }
  }

  #object(part: ObjectPart, spot: Spot, here: Here): void {
    if (part.rest === 'unstated' && !here.enclosed) {
      this.found.push({ part: spot, chosen: here.chosen, root: here.root });
    }
    for (const [name, { shape }] of part.fields ?? []) {
      this.#below(within(spot, shape, { step: 'field', name }), { into: 'field', name });
    }
    for (const [index, { shape }] of (part.patterns ?? []).entries()) {
      this.#below(within(spot, shape, { step: 'pattern', index }), { into: 'other-keys' });
    }
    if (part.rest !== 'unstated' && part.rest !== 'dropped') {
      this.#below(within(spot, part.rest, { step: 'rest' }), { into: 'other-keys' });
    }
  }

  #array(part: ArrayPart, spot: Spot): void {
    for (const [index, shape] of (part.positions ?? []).entries()) {
      this.#below(within(spot, shape, { step: 'position', index }), { into: 'position', index });
    }
    if (part.after !== 'unstated') {
      this.#below(within(spot, part.after, { step: 'after' }), { into: 'later-items' });
    }
  }

  #refer({ target }: Edge, here: Here): void {
    const to = resolvedIn(target);
    if (to === undefined || this.#reached.some((one) => isDeepStrictEqual(one, { to, by: here }))) {
      return;
    }
    this.#reached.push({ to, by: here });
    const definition = this.#model.definitions.find((one) => isDeepStrictEqual(one.id, to));
    if (definition !== undefined) {
      this.#visit({ definition: to, steps: [], shape: definition.shape }, here);
    }
  }

  #visit(spot: Spot, here: Here): void {
    const { shape } = spot;
    switch (shape.kind) {
      case 'all':
        this.#branches(shape.of, spot, here);
        return;
      case 'some':
      case 'one':
      case 'first':
        this.#branches(shape.of, spot, { ...here, chosen: true });
        return;
      case 'by-key': {
        const branches = shape.branches.map((branch) => branch.shape);
        this.#branches(branches, spot, { ...here, chosen: true });
        return;
      }
      case 'when':
        // The test describes nothing; the branch taken does.
        if (shape.then !== undefined) {
          this.#visit(within(spot, shape.then, { step: 'then' }), here);
        }
        if (shape.otherwise !== undefined) {
          this.#visit(within(spot, shape.otherwise, { step: 'otherwise' }), here);
        }
        return;
      case 'by-kind': {
        const { object, array } = shape.kinds;
        if (object !== undefined && object !== 'any') {
          this.#object(object, spot, here);
        }
        if (array !== undefined && array !== 'any') {
          this.#array(array, spot);
        }
        return;
      }
      case 'reference':
      case 'reference-in-scope':
        this.#refer(shape.edge, here);
        return;
      case 'rest-of':
        if (shape.keys !== undefined && shape.keys !== 'dropped') {
          this.#below(within(spot, shape.keys, { step: 'keys' }), { into: 'other-keys' });
        }
        if (shape.items !== undefined) {
          this.#below(within(spot, shape.items, { step: 'items' }), { into: 'later-items' });
        }
        this.#visit(within(spot, shape.over, { step: 'over' }), {
          ...here,
          enclosed: here.enclosed || shape.keys !== undefined,
        });
        return;
      case 'absent-becomes':
      case 'said':
      case 'tested':
        // What a string holds is no place in the value, and nor is what a test asks of it.
        this.#visit(within(spot, shape.of), here);
        return;
      case 'every':
      case 'none':
      case 'values':
      case 'template':
      case 'not':
        // None of these describes an object.
        return;
    }
  }

  #branches(of: readonly Shape[], spot: Spot, here: Here): void {
    for (const [index, branch] of of.entries()) {
      this.#visit(within(spot, branch, { step: 'branch', index }), here);
    }
  }
}

function severalOrOne(parts: number): 'together' | 'alone' {
  return parts > 1 ? 'together' : 'alone';
}

function distinct(spots: readonly Spot[]): readonly Spot[] {
  return spots.filter((one, index) => spots.findIndex((other) => isSameSpot(one, other)) === index);
}

/** What is supplied at a place, where any part that describes it states no policy. */
function suppliedAt(at: readonly Into[], found: readonly Found[]): readonly SuppliedClosure[] {
  if (found.length === 0) {
    return [];
  }
  const parts = distinct(found.map((one) => one.part)).length;
  const how = found.some((one) => one.chosen) ? 'chosen' : severalOrOne(parts);
  const roots = distinct(found.map((one) => one.root)).length > 1 ? 'several' : 'one';
  return [{ at, parts, how, roots }];
}

/** Whether the same shapes are applied at two places, and so the same closure supplied. */
function isDescribedAlike(one: Place, other: Place): boolean {
  return (
    one.roots.length === other.roots.length &&
    one.roots.every((root) => other.roots.some((same) => isSameSpot(root, same)))
  );
}

/**
 * Finds every place in a value of the model's entry where the profile supplies a closure.
 *
 * A value of a definition that reaches itself has places without end, but the shapes applied at
 * a place are some of those the model states, so only so many places differ. They are found by
 * fixed point: a place to which the same shapes are applied as to one already met has the same
 * closures at it and below it, and is not gone into again. So each closure is given once, at the
 * nearest place that has it, and none is left out.
 */
export function suppliedClosures(model: Model): readonly SuppliedClosure[] {
  const entry = model.definitions.find((one) => isDeepStrictEqual(one.id, model.entry));
  if (entry === undefined) {
    return [];
  }
  const start: Spot = { definition: entry.id, steps: [], shape: entry.shape };
  const met: Place[] = [{ at: [], roots: [start] }];
  const supplied: SuppliedClosure[] = [];
  // What is added to a list while it is gone through is met too.
  for (const { at, roots } of met) {
    const { found, inside } = new Describing(model, roots);
    supplied.push(...suppliedAt(at, found));
    for (const { step, roots: next } of inside) {
      const place: Place = { at: [...at, step], roots: next };
      if (!met.some((one) => isDescribedAlike(one, place))) {
        met.push(place);
      }
    }
  }
  return supplied;
}

/** What JSON Schema can write for one supplied closure. */
type Writing =
  | { readonly can: true; readonly as: 'a closed object' | 'a closure over the composition' }
  | { readonly can: false; readonly because: string };

const SEVERAL =
  'two places in the schema describe one place in the value, and no one of them can close it';

/** What JSON Schema Draft 2020-12 can write for a supplied closure. */
export function inJsonSchema(supplied: SuppliedClosure): Writing {
  if (supplied.roots === 'several') {
    return { can: false, because: SEVERAL };
  }
  return {
    can: true,
    as: supplied.how === 'alone' ? 'a closed object' : 'a closure over the composition',
  };
}
