/**
 * What every reader of a part of an OpenAPI document shares: what has been defined, what
 * was left unsaid, what was refused, and the ways to take a value from a source node.
 *
 * Each object has the list of the fields read of it, and any other field is refused where
 * it stands, as not yet built: whether the format knows the field is for the check of the
 * publisher's schema, which is not here. Where a value is refused as not valid, that
 * schema or a rule the specification lists (SPEC-FV-2) refuses it.
 */

import { DOCUMENT, NONE } from '../../build.js';
import type { DefinitionId, Shape, Step, TemplatePart } from '../../model.js';
import type { Defined, Definitions, Kind, Root, UseOf } from '../../root.js';
import type { Ignored, Sourced } from '../../types/record.js';
import type { Version } from '../../types/version.js';

import { readTemplate } from '../grammar/path-template.js';

import { notRead, notYetBuilt } from './source.js';
import type { ReadShape } from './keywords.js';
import type { Read, Rejection, SourceNode, Words } from './source.js';

type Unsaid = Root['record']['unsaid'][number];

/**
 * A document as it is read. Its record says what else its source holds that means nothing,
 * so that nothing is passed over in silence.
 */
export interface DocumentRoot extends Root {
  readonly record: Root['record'] & { readonly ignored: readonly Ignored[] };
}

/** A place in the document, in the model's own terms. */
export type Place = readonly Step[];

/** An object's members, and whether each is one that is read. */
export interface Fields {
  readonly node: SourceNode;
  readonly members: ReadonlyMap<string, SourceNode>;
  readonly sound: boolean;
}

export const NO_EXTENSIONS = new Map<string, never>();

export function part(kind: 'scheme' | 'tag', name: string): Step {
  return { step: 'part', kind, name };
}

function idAt(place: Place): DefinitionId {
  return { resource: DOCUMENT, place };
}

export function membersOf(node: SourceNode | undefined): Fields['members'] {
  return node?.kind === 'object' ? node.members : new Map<string, SourceNode>();
}

/**
 * Keeps what is read of one document and every failure met. A value given in place of one
 * that was refused is never seen: `result` gives the refusals instead, and only those that
 * say the document is not read where there are any.
 */
export class Reading {
  readonly #readShape: ReadShape;
  readonly #failures: Rejection[] = [];
  readonly #unsaid: Unsaid[] = [];
  readonly #ignored: Ignored[] = [];
  readonly #places: Sourced[] = [];
  readonly #definitions: { readonly [K in Kind]: Defined<K>[] } = {
    shape: [],
    'path-item': [],
    operation: [],
    parameter: [],
    header: [],
    body: [],
    media: [],
    response: [],
    example: [],
    follow: [],
    callback: [],
    scheme: [],
    tag: [],
  };

  constructor(readShape: ReadShape) {
    this.#readShape = readShape;
  }

  result(entry: Root['entry'], version: Version): Read<DocumentRoot> {
    const unreadable = this.#failures.filter((failure) => failure.kind === 'NOT-READ');
    const [first, ...rest] = unreadable.length > 0 ? unreadable : this.#failures;
    if (first !== undefined) {
      return { ok: false, error: [first, ...rest] };
    }
    const definitions: Definitions = this.#definitions;
    return {
      ok: true,
      value: {
        entry,
        definitions,
        resources: [{ id: DOCUMENT, dynamicAnchors: new Map() }],
        record: {
          written: [],
          places: this.#places,
          closed: [],
          unsaid: this.#unsaid,
          ignored: this.#ignored,
          versions: [{ of: DOCUMENT, is: version }],
        },
      },
    };
  }

  /** The shape that the definition at a place holds. */
  shape(node: SourceNode, place: Place): Shape {
    const shape = this.#readShape(node);
    if (shape.ok) {
      const id = idAt(place);
      for (const one of shape.places) {
        this.#places.push({ thing: 'shape', in: id, steps: one.steps, place: one.place });
      }
      return shape.value;
    }
    this.#failures.push(...shape.error);
    return NONE;
  }

  /** An address, or nothing where its braces are out of place. */
  template(node: SourceNode, text: string): readonly TemplatePart[] | undefined {
    const read = readTemplate(text);
    if (read.ok) {
      return read.value;
    }
    this.owed(node, 'an address with braces out of place', read.error.why);
    return undefined;
  }

  words(fields: Fields): { readonly summary?: string; readonly description?: string } {
    const summary = fields.members.get('summary');
    return {
      ...(summary === undefined ? {} : { summary: this.text(summary) }),
      ...this.description(fields),
    };
  }

  description({ members }: Fields): { readonly description?: string } {
    const node = members.get('description');
    return node === undefined ? {} : { description: this.text(node) };
  }

  /** An object's members, each that is not one of the fields read refused where it stands. */
  fields(node: SourceNode, what: string, read: readonly string[]): Fields {
    const members = new Map(this.members(node));
    const others = [...members].filter(([name]) => !read.includes(name));
    for (const [name, member] of others) {
      this.owed(member, { says: 'a field of', part: what }, name);
    }
    return { node, members, sound: node.kind === 'object' && others.length === 0 };
  }

  /** A field its object must have. One missing where something else was refused is not said. */
  required({ node, members, sound }: Fields, name: string): SourceNode {
    const field = members.get(name);
    if (field === undefined && sound) {
      this.invalid(node, { says: 'missing', field: name });
    }
    return field ?? { kind: 'null', place: node.place };
  }

  members(node: SourceNode | undefined): readonly (readonly [string, SourceNode])[] {
    if (node !== undefined && node.kind !== 'object') {
      this.wrongKind(node, 'object');
    }
    return [...membersOf(node)];
  }

  items(node: SourceNode | undefined): readonly SourceNode[] {
    if (node === undefined || node.kind === 'array') {
      return node?.items ?? [];
    }
    this.wrongKind(node, 'array');
    return [];
  }

  text(node: SourceNode): string {
    if (node.kind === 'string') {
      return node.value;
    }
    this.wrongKind(node, 'string');
    return '';
  }

  truth(node: SourceNode): boolean {
    if (node.kind === 'boolean') {
      return node.value;
    }
    this.wrongKind(node, 'boolean');
    return true;
  }

  /** Holds a part at its place, and gives a use of it. */
  define<K extends Exclude<Kind, 'shape'>>(
    node: SourceNode,
    kind: K,
    place: Place,
    is: Defined<K>['is'],
  ): UseOf<K> {
    const held: Defined<K>[] = this.#definitions[kind];
    held.push({ id: idAt(place), aliases: [], is });
    this.cameFrom(node, place);
    return { edge: this.edge(kind, place) };
  }

  /** Holds the shape a node describes, under a name. Its place is that of the shape. */
  name(node: SourceNode, place: Place): void {
    this.#definitions.shape.push({ id: idAt(place), aliases: [], is: this.shape(node, place) });
  }

  /** Says where the source has a part. */
  cameFrom({ place }: SourceNode, at: Place): void {
    this.#places.push({ thing: 'part', in: idAt(at), place });
  }

  edge<K extends Kind>(kind: K, place: Place): UseOf<K>['edge'] {
    return { kind, target: { state: 'resolved', to: { resource: DOCUMENT, place } } };
  }

  /** Whether a scheme or a tag of a name is defined so far. */
  holds(kind: 'scheme' | 'tag', name: string): boolean {
    return this.#definitions[kind].some(({ id }) =>
      id.place.some((step) => step.step === 'part' && step.name === name),
    );
  }

  leftUnsaid(place: Place, fact: Unsaid['fact'], from: Unsaid['from']): void {
    this.#unsaid.push({ of: { resource: DOCUMENT, place }, fact, from });
  }

  /** Names a definition that is not read, for the format says that it is ignored. */
  ignore({ place }: SourceNode, name: string, why: Ignored['why']): void {
    this.#ignored.push({ name, place, why });
  }

  owed(node: SourceNode, capability: Words, why: Words): void {
    this.#failures.push(...notYetBuilt(node, capability, why).error);
  }

  invalid(node: SourceNode, why: Words): void {
    this.#failures.push(...notRead(node, 'validity', why).error);
  }

  wrongKind(node: SourceNode, kind: SourceNode['kind']): void {
    this.invalid(node, { says: 'wanted', kind });
  }
}
