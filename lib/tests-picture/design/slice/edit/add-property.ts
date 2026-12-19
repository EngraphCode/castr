/**
 * Adds a property to the object of one response.
 *
 * Every object that describes the response gets it: that of each item where the response
 * is an array, and that of each branch where it is a choice. A value is then accepted with
 * the property where it was accepted without it, by the same branch. A branch that takes
 * no object is left, as is `type: object` alone beside a choice, whose branches say the rest.
 *
 * A response may refer to a schema that others refer to too, and to change that is to
 * change theirs. So the caller says what to do there, and there is no usual answer.
 */

import { isDeepStrictEqual } from 'node:util';

import { object } from '../../build.js';
import type { ByKind, DefinitionId, Field, ObjectPart, Shape, Status } from '../../model.js';
import { definitionAt } from '../../root.js';
import type { Defined, Kind, Root, RootContent } from '../../root.js';
import { readMediaType } from '../grammar/media-type.js';
import { within } from '../write/refusal.js';
import type { ModelPlace } from '../write/refusal.js';

import {
  edgesOf,
  edgesOfEntry,
  editable,
  everyDefinition,
  operationsOf,
  placeOf,
  reachedFrom,
  refused,
  sound,
  targetOf,
  withEach,
} from './edited.js';
import type { Edited, EditRefusal, OperationAddress } from './edited.js';

export interface ResponseAddress {
  readonly operation: OperationAddress;
  readonly on: Status;
  /** The media type's own text, as the document keys the content. */
  readonly mediaType: string;
}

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

const ANY_OBJECT = object({});

/** A shape with the property in it, or nothing where the shape describes no object. */
type Added = Edited<Shape | undefined>;

const NO_OBJECT: Added = { ok: true, value: undefined };

/** One addition, with each named schema it changed on the way. */
class Adder {
  readonly changed = new Map<Defined<'shape'>, Shape>();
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
        return changedTo(this.add(shape.of, at), (of) => ({ ...shape, of }));
      case 'all':
      case 'some':
      case 'one':
      case 'first':
        return this.#toBranches(shape, at);
      case 'reference':
        return this.#toReferred(shape, at);
      case 'none':
        return NO_OBJECT;
      case 'values':
        return shape.values.some(({ kind }) => kind === 'object' || kind === 'array')
          ? this.refuse('NOT-YET-BUILT', 'a list of values that are objects', at)
          : NO_OBJECT;
      default:
        return this.refuse('NOT-YET-BUILT', shape.kind, at);
    }
  }

  refuse(
    kind: EditRefusal['kind'],
    why: string,
    at: ModelPlace,
    more: Pick<EditRefusal, 'sharedWith'> = {},
  ): ReturnType<typeof refused> {
    return refused(kind, why, { ...this.#address, at, ...more });
  }

  #toKinds(kinds: ByKind, at: ModelPlace): Added {
    const { object: part, array } = kinds;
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
      return this.refuse('NOT-YET-BUILT', 'an array whose items are not all alike', at);
    }
    if (inObject === undefined && inItems.value === undefined) {
      return NO_OBJECT;
    }
    return {
      ok: true,
      value: {
        kind: 'by-kind',
        kinds: {
          ...kinds,
          ...(inObject && { object: inObject.value }),
          ...(inItems.value &&
            array !== undefined &&
            array !== 'any' && { array: { ...array, after: inItems.value } }),
        },
      },
    };
  }

  /** An object that says something of its keys besides their names may refuse a new one. */
  #toObject(part: 'any' | ObjectPart, at: ModelPlace): Edited<ObjectPart> {
    const { name, field } = this.#property;
    if (part === 'any') {
      return this.refuse('NOT-YET-BUILT', 'an object of which nothing is said', at);
    }
    if (part.fields?.has(name) === true || part.required?.has(name) === true) {
      const why = 'the object has a property of this name';
      return this.refuse('CLASH', why, within(at, { step: 'field', name }));
    }
    if (part.names !== undefined || part.patterns !== undefined || part.count !== undefined) {
      return this.refuse('NOT-YET-BUILT', 'an object with a rule for its keys', at);
    }
    return {
      ok: true,
      value: { ...part, fields: new Map([...(part.fields ?? []), [name, field]]) },
    };
  }

  #toBranches(
    shape: Extract<Shape, { readonly kind: 'all' | 'some' | 'one' | 'first' }>,
    at: ModelPlace,
  ): Added {
    let isAdded = false;
    const of: Shape[] = [];
    for (const [index, branch] of shape.of.entries()) {
      const isWrapper = shape.kind === 'all' && isDeepStrictEqual(branch, ANY_OBJECT);
      const added = isWrapper ? NO_OBJECT : this.add(branch, within(at, { step: 'branch', index }));
      if (!added.ok) {
        return added;
      }
      isAdded ||= added.value !== undefined;
      of.push(added.value ?? branch);
    }
    return isAdded ? { ok: true, value: { ...shape, of } } : NO_OBJECT;
  }

  #toReferred(shape: Extract<Shape, { readonly kind: 'reference' }>, at: ModelPlace): Added {
    const { target } = shape.edge;
    const found =
      target.state === 'resolved' ? definitionAt(this.#root, 'shape', target.to) : undefined;
    if (found === undefined) {
      return this.refuse('NOT-YET-BUILT', 'a reference to nothing the document holds', at);
    }
    const { referenced } = this.#property;
    if (referenced === 'refuse') {
      const why = 'the response refers to a schema that others may refer to';
      const sharedWith = otherUsersOf(this.#root, found, this.#address.operation);
      return this.refuse('SHARED', why, placeOf(found), { sharedWith });
    }
    if (this.changed.has(found)) {
      return { ok: true, value: shape };
    }
    if (this.#within.has(found)) {
      return this.refuse('NOT-YET-BUILT', 'a schema that is itself, with no object between', at);
    }
    this.#within.add(found);
    const added = this.add(found.is, placeOf(found));
    this.#within.delete(found);
    if (referenced === 'copy' || !added.ok || added.value === undefined) {
      return added;
    }
    this.changed.set(found, added.value);
    return { ok: true, value: shape };
  }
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
function mediaAt(root: Root, address: ResponseAddress): Edited<Defined<'media'>> {
  const operation = editable(root, address.operation);
  if (!operation.ok) {
    return operation;
  }
  const use = operation.value.is.responses.find(({ on }) => isDeepStrictEqual(on, address.on));
  const response = use && targetOf(root, use.response);
  if (response === undefined) {
    const why = 'the operation has no response at this status';
    return refused('UNKNOWN-RESPONSE', why, { ...address, at: placeOf(operation.value) });
  }
  const asked = readMediaType(address.mediaType);
  const entry: RootContent | undefined = response.is.content.find(
    ({ range }) => asked.ok && isDeepStrictEqual(range, asked.value),
  );
  const media = entry && targetOf(root, entry.media);
  if (media === undefined) {
    const why = 'the response has no content of this media type';
    return refused('UNKNOWN-MEDIA-TYPE', why, { ...address, at: placeOf(response) });
  }
  if (isUsedAgain(root, 'response', response) || isUsedAgain(root, 'media', media)) {
    const why = 'a response or its content that is used in more than one place';
    return refused('NOT-YET-BUILT', why, { ...address, at: placeOf(response) });
  }
  return { ok: true, value: media };
}

/** The document with the property in the response, after those its object has. */
export function addProperty(
  root: Root,
  address: ResponseAddress,
  property: Property,
): Edited<Root> {
  const found = mediaAt(root, address);
  if (!found.ok) {
    return found;
  }
  const { value: media } = found;
  const adder = new Adder(root, address, property);
  const added: Added =
    media.is.whole === undefined ? NO_OBJECT : adder.add(media.is.whole, placeOf(media));
  if (!added.ok) {
    return added;
  }
  const { value: whole } = added;
  if (whole === undefined) {
    return adder.refuse('NO-OBJECT', 'the response holds no object', placeOf(media));
  }
  const inMedia = withEach(root, 'media', (one) =>
    one === media ? { ...one, is: { ...one.is, whole } } : one,
  );
  const inSchemas = withEach(inMedia, 'shape', (one) => ({
    ...one,
    is: adder.changed.get(one) ?? one.is,
  }));
  return sound(inSchemas, address.operation);
}
