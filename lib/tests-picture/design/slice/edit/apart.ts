/**
 * Whether two branches of a choice can both accept one value, for a choice an edit reaches.
 *
 * `branches.ts` answers this of one document. An edit has two, the one before and the one
 * after, and what it adds is the one thing that may not be the reason: a key that only the
 * new document requires would keep apart what the old one did not. So the key is passed
 * over here, and every other reason has to hold in both. Yes is certain; no means only that
 * it was not seen.
 */

import type { ByKind, Constant, ObjectPart, Shape } from '../../model.js';
import { resolvedIn } from '../../shapes.js';
import { isToldApart } from '../branches.js';
import type { Look } from '../look.js';

export interface Documents {
  readonly before: Look;
  readonly after: Look;
  /** The key the edit adds. */
  readonly added: string;
}

/** What a shape comes to, past its annotations and references, if that has an end. */
function resolved(shape: Shape, look: Look, met: ReadonlySet<Shape> = new Set()): Shape {
  if (shape.kind === 'said') {
    return resolved(shape.of, look, met);
  }
  const to = shape.kind === 'reference' ? resolvedIn(shape.edge.target) : undefined;
  const found = to && look(to);
  return found === undefined || met.has(found)
    ? shape
    : resolved(found, look, new Set([...met, found]));
}

/** Whether no value is accepted by both, as `documents` has them after the edit. */
export function areApart(
  one: Shape,
  other: Shape,
  documents: Documents,
  met: ReadonlySet<Shape> = new Set(),
): boolean {
  const left = resolved(one, documents.after);
  const right = resolved(other, documents.after);
  if (met.has(left) && met.has(right)) {
    return false;
  }
  const within = new Set([...met, left, right]);
  const apart = (a: Shape, b: Shape): boolean => areApart(a, b, documents, within);
  const byBranch =
    branchesApart(left, (branch) => apart(branch, right)) ??
    branchesApart(right, (branch) => apart(left, branch));
  if (byBranch !== undefined) {
    return byBranch;
  }
  if (left.kind === 'values') {
    return left.values.every((value) => takesNone(right, value));
  }
  if (right.kind === 'values') {
    return right.values.every((value) => takesNone(left, value));
  }
  return (
    left.kind === 'by-kind' &&
    right.kind === 'by-kind' &&
    kindsApart(left.kinds, right.kinds, documents)
  );
}

function branchesApart(shape: Shape, isApart: (branch: Shape) => boolean): boolean | undefined {
  switch (shape.kind) {
    case 'some':
    case 'one':
    case 'first':
      return shape.of.every(isApart);
    case 'all':
      return shape.of.some(isApart);
    case 'by-key':
      return shape.branches.every((branch) => isApart(branch.shape));
    case 'tested':
      return isApart(shape.of);
    case 'every':
    case 'none':
    case 'by-kind':
    case 'values':
    case 'template':
    case 'not':
    case 'when':
    case 'reference':
    case 'reference-in-scope':
    case 'rest-of':
    case 'absent-becomes':
    case 'said':
      return undefined;
  }
}

/** Whether a shape takes no value of a stated value's kind. */
function takesNone(shape: Shape, { kind }: Constant): boolean {
  return shape.kind === 'values'
    ? shape.values.every((value) => value.kind !== kind)
    : shape.kind === 'by-kind' && shape.kinds[kind] === undefined;
}

function kindsApart(one: ByKind, other: ByKind, documents: Documents): boolean {
  const { object: a, ...its } = one;
  const { object: b, ...others } = other;
  const stated = new Map(Object.entries(others));
  const isShared = Object.entries(its).some(
    ([kind, part]) => part !== undefined && stated.get(kind) !== undefined,
  );
  return (
    !isShared &&
    (a === undefined ||
      b === undefined ||
      (a !== 'any' &&
        b !== 'any' &&
        (needsWhatIsRefused(a, b, documents) || needsWhatIsRefused(b, a, documents))))
  );
}

/** Whether one object needs a key that the other refuses, or takes no such value for. */
function needsWhatIsRefused(one: ObjectPart, other: ObjectPart, documents: Documents): boolean {
  const fields = [...(one.fields ?? [])].flatMap(([name, { presence }]) =>
    presence === 'required' ? [name] : [],
  );
  return [...fields, ...(one.required ?? [])].some((name) => {
    if (name === documents.added) {
      return false;
    }
    const own = one.fields?.get(name)?.shape;
    const its = other.fields?.get(name)?.shape;
    if (its === undefined) {
      return other.patterns === undefined && isClosed(other);
    }
    return (
      own !== undefined &&
      isToldApart(own, [its], documents.before) &&
      isToldApart(own, [its], documents.after)
    );
  });
}

export function isClosed({ rest }: ObjectPart): boolean {
  return typeof rest === 'object' && rest.kind === 'none';
}
