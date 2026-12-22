/**
 * Adds a property to the object of one response.
 *
 * Every object that describes the response gets it: that of each item where the response
 * is an array, and that of each branch where it is a choice. A value is then accepted with
 * the property where it was accepted without it, by the same branch. A branch that takes
 * no object is left, as is `type: object` alone beside a choice, whose branches say the rest.
 *
 * No other answer changes. A value accepted before is refused only for want of a property
 * that is now required, and `answers.ts` looks at every choice the addition reaches. What is
 * not seen to be safe is refused, with the place.
 *
 * A response may refer to a schema that others refer to too, and to change that is to
 * change theirs. So the caller says what to do there, and there is no usual answer.
 */

import { isDeepStrictEqual } from 'node:util';

import type { ContentEntry } from '../../boundary.js';
import type { ByKind, DefinitionId, Field, ObjectPart, Shape } from '../../model.js';
import { nothingElse } from '../../nothing-else.js';
import { definitionAt } from '../../root.js';
import type { Defined, Kind, Root } from '../../root.js';
import { atLeastOne, ofKinds, resolvedIn, saying } from '../../shapes.js';
import { readMediaType } from '../grammar/media-type.js';
import { within } from '../write/refusal.js';
import type { ModelPlace } from '../write/refusal.js';

import { ANY_OBJECT, answersChanged } from './answers.js';
import { recordWithCopies } from './copied.js';
import {
  edgesOf,
  edgesOfEntry,
  editable,
  everyDefinition,
  operationsOf,
  placeOf,
  reachedFrom,
  sound,
  targetOf,
  withEach,
} from './edited.js';
import { answering, refused, unless } from './refusal.js';
import type { Edited, OperationAddress, ResponseAddress, Tried } from './refusal.js';

export interface Property {
  readonly name: string;
  readonly field: Field;
  /**
   * What to do where the response refers to a schema the document names:
   *
   * - `refuse`: change nothing, and say which other operations use that schema;
   * - `copy`: this response holds a copy with the property, and no longer refers to it;
   * - `every use`: the named schema gets it, and so does all that refers to it.
   */
  readonly referenced: 'refuse' | 'copy' | 'every use';
}

/** A shape with the property in it, or nothing where the shape describes no object. */
type Added = Tried<Shape | undefined>;

const NO_OBJECT: Added = { ok: true, value: undefined };

/** One addition, with each named schema it changed on the way. */
class Adder {
  readonly changed = new Map<Defined<'shape'>, Shape>();
  /** Each object part made, which has the property. */
  readonly parts = new Set<ObjectPart>();
  /** Each reference that a copy stands in place of, with the schema copied. */
  readonly copies: { at: ModelPlace; of: Defined<'shape'> }[] = [];
  readonly #root: Root;
  readonly #address: ResponseAddress;
  readonly #property: Property;
  /** The named schemas being gone through, so that one which holds itself ends. */
  readonly #within = new Set<Defined<'shape'>>();

  constructor(root: Root, address: ResponseAddress, property: Property) {
    this.#root = root;
    this.#address = address;
    this.#property = property;
  }

  add(shape: Shape, at: ModelPlace): Added {
    switch (shape.kind) {
      case 'by-kind':
        return this.#toKinds(shape.kinds, at);
      case 'said':
        return changedTo(this.add(shape.of, at), (of) => saying(shape.said, of));
      case 'all':
      case 'some':
      case 'one':
      case 'first':
        return this.#toBranches(shape, at);
      case 'reference':
        return this.#toReferred(shape, at);
      case 'none':
        return NO_OBJECT;
      case 'template':
        return NO_OBJECT;
      case 'values':
        return shape.values.some(({ kind }) => kind === 'object' || kind === 'array')
          ? notYetBuilt('a list of values that are objects', at)
          : NO_OBJECT;
      case 'every':
      case 'by-key':
      case 'tested':
      case 'not':
      case 'when':
      case 'reference-in-scope':
      case 'rest-of':
      case 'absent-becomes':
        return notYetBuilt(shape.kind, at);
    }
  }

  #toKinds(kinds: ByKind, at: ModelPlace): Added {
    const { object: part, array, null: _n, boolean: _b, number: _d, string: _s, ...left } = kinds;
    nothingElse(left);
    const inObject = part === undefined ? undefined : this.#toObject(part, at);
    if (inObject?.ok === false) {
      return inObject;
    }
    const inItems =
      array === undefined || array === 'any' || array.after === 'unstated'
        ? NO_OBJECT
        : this.add(array.after, within(at, { step: 'after' }));
    if (!inItems.ok) {
      return inItems;
    }
    if (array !== undefined && array !== 'any' && (array.positions || array.contains)) {
      return notYetBuilt('an array whose items are not all alike', at);
    }
    if (inObject === undefined && inItems.value === undefined) {
      return NO_OBJECT;
    }
    return {
      ok: true,
      value: ofKinds({
        ...kinds,
        ...(inObject && { object: inObject.value }),
        ...(inItems.value &&
          array !== undefined &&
          array !== 'any' && { array: { ...array, after: inItems.value } }),
      }),
    };
  }

  /** An object that says something of its keys besides their names may refuse a new one. */
  #toObject(part: 'any' | ObjectPart, at: ModelPlace): Tried<ObjectPart> {
    const { name, field } = this.#property;
    if (part === 'any') {
      return notYetBuilt('an object of which nothing is said', at);
    }
    const { fields, patterns, required, names, rest, count, ...left } = part;
    nothingElse(left);
    if (fields?.has(name) === true || required?.has(name) === true) {
      return refused({ kind: 'CLASH', at: within(at, { step: 'field', name }), why: {} });
    }
    if (names !== undefined || patterns !== undefined || count !== undefined) {
      return notYetBuilt('an object with a rule for its keys', at);
    }
    if (!acceptsAllOf(field.shape, rest)) {
      return refused({ kind: 'NARROWS', at, why: {} });
    }
    const value = { ...part, fields: new Map([...(fields ?? []), [name, field]]) };
    this.parts.add(value);
    return { ok: true, value };
  }

  #toBranches(
    shape: Extract<Shape, { readonly kind: 'all' | 'some' | 'one' | 'first' }>,
    at: ModelPlace,
  ): Added {
    let isAdded = false;
    const branches: Shape[] = [];
    for (const [index, branch] of shape.of.entries()) {
      const isWrapper = shape.kind === 'all' && isDeepStrictEqual(branch, ANY_OBJECT);
      const added = isWrapper ? NO_OBJECT : this.add(branch, within(at, { step: 'branch', index }));
      if (!added.ok) {
        return added;
      }
      isAdded ||= added.value !== undefined;
      branches.push(added.value ?? branch);
    }
    const of = atLeastOne(branches);
    return isAdded && of !== undefined ? { ok: true, value: { ...shape, of } } : NO_OBJECT;
  }

  #toReferred(shape: Extract<Shape, { readonly kind: 'reference' }>, at: ModelPlace): Added {
    const { target, ...left } = shape.edge;
    nothingElse(left);
    const to = resolvedIn(target);
    const found = to && definitionAt(this.#root, 'shape', to);
    if (found === undefined) {
      return notYetBuilt('a reference to nothing the document holds', at);
    }
    const { referenced } = this.#property;
    if (referenced === 'refuse') {
      const sharedWith = otherUsersOf(this.#root, found, this.#address.operation);
      return refused({ kind: 'SHARED', at: placeOf(found), why: { sharedWith } });
    }
    if (this.changed.has(found)) {
      return { ok: true, value: shape };
    }
    if (this.#within.has(found)) {
      return notYetBuilt('a schema that is itself, with no object between', at);
    }
    this.#within.add(found);
    const added = this.add(found.is, placeOf(found));
    this.#within.delete(found);
    if (!added.ok || added.value === undefined) {
      return added;
    }
    if (referenced === 'copy') {
      this.copies.push({ at, of: found });
      return added;
    }
    this.changed.set(found, added.value);
    return { ok: true, value: shape };
  }
}

function notYetBuilt(of: string, at: ModelPlace): Tried<never> {
  return refused({ kind: 'NOT-YET-BUILT', at, why: { of } });
}

/**
 * Whether a property's shape is seen to accept all that an object accepted under any name it
 * did not state. An object that states no policy for those is closed, so it accepted none.
 */
function acceptsAllOf(shape: Shape, rest: ObjectPart['rest']): boolean {
  if (rest === 'unstated') {
    return true;
  }
  if (rest === 'dropped') {
    return false;
  }
  const [its, all] = [meaningOf(shape), meaningOf(rest)];
  return all.kind === 'none' || its.kind === 'every' || isDeepStrictEqual(its, all);
}

function meaningOf(shape: Shape): Shape {
  return shape.kind === 'said' ? meaningOf(shape.of) : shape;
}

function changedTo(added: Added, change: (shape: Shape) => Shape): Added {
  return added.ok && added.value !== undefined ? { ok: true, value: change(added.value) } : added;
}

/** The operations, but for the one addressed, from which a schema is reached. */
function otherUsersOf(
  root: Root,
  schema: Defined<'shape'>,
  address: OperationAddress,
): readonly DefinitionId[] {
  const own = editable(root, address);
  const others = new Set(operationsOf(root).map(({ operation }) => operation));
  if (own.ok) {
    others.delete(own.value);
  }
  return [...others]
    .filter((one) => reachedFrom(root, edgesOf(root, 'operation', one)).has(schema))
    .map(({ id }) => id);
}

/** Whether a part is used from more than one place, so that to change it changes another. */
function isUsedAgain(root: Root, kind: Kind, { id }: Defined<Kind>): boolean {
  const edges = [
    ...edgesOfEntry(root),
    ...everyDefinition(root).flatMap((one) => edgesOf(root, one.kind, one.one)),
  ];
  return edges.filter((one) => one.kind === kind && isDeepStrictEqual(one.to, id)).length > 1;
}

/** What the response at an address holds, where nothing else uses it. */
function mediaAt(root: Root, address: ResponseAddress): Tried<Defined<'media'>> {
  const operation = editable(root, address.operation);
  if (!operation.ok) {
    return operation;
  }
  const use = operation.value.is.responses?.find(({ on }) => isDeepStrictEqual(on, address.on));
  const response = use && targetOf(root, use.response);
  if (response === undefined) {
    return refused({ kind: 'UNKNOWN-RESPONSE', at: placeOf(operation.value), why: {} });
  }
  const asked = readMediaType(address.mediaType);
  const entry: ContentEntry | undefined = response.is.content.find(
    ({ range }) => asked.ok && isDeepStrictEqual(range, asked.value),
  );
  const media = entry && targetOf(root, entry.media);
  if (media === undefined) {
    return refused({ kind: 'UNKNOWN-MEDIA-TYPE', at: placeOf(response), why: {} });
  }
  if (isUsedAgain(root, 'response', response) || isUsedAgain(root, 'media', media)) {
    return notYetBuilt('a response or its content used in more than one place', placeOf(response));
  }
  return { ok: true, value: media };
}

/** The document with the property in the response, after those its object has. */
export function addProperty(
  root: Root,
  address: ResponseAddress,
  property: Property,
): Edited<Root> {
  const asked = { edit: 'add a property', property: property.name, ...address } as const;
  return answering(asked, withProperty(root, address, property));
}

function withProperty(root: Root, address: ResponseAddress, property: Property): Tried<Root> {
  const found = mediaAt(root, address);
  if (!found.ok) {
    return found;
  }
  const { value: media } = found;
  const {
    whole: stated,
    each: _e,
    encodings: _c,
    example: _o,
    examples: _x,
    extensions: _s,
    ...left
  } = media.is;
  nothingElse(left);
  const adder = new Adder(root, address, property);
  const added: Added = stated === undefined ? NO_OBJECT : adder.add(stated, placeOf(media));
  if (!added.ok) {
    return added;
  }
  const { value: whole } = added;
  if (whole === undefined) {
    return refused({ kind: 'NO-OBJECT', at: placeOf(media), why: {} });
  }
  const inMedia = withEach(root, 'media', (one) =>
    one === media ? { ...one, is: { ...one.is, whole } } : one,
  );
  const inSchemas = withEach(inMedia, 'shape', (one) => ({
    ...one,
    is: adder.changed.get(one) ?? one.is,
  }));
  const { record } = root;
  const made = sound({ ...inSchemas, record: recordWithCopies(record, media.id, adder.copies) });
  if (!made.ok) {
    return made;
  }
  const { name, field } = property;
  const { parts } = adder;
  return unless(
    answersChanged({ before: root, after: made.value, name, field, parts }),
    made.value,
  );
}
