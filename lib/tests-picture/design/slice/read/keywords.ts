/**
 * One schema object while it is read: its keywords, each taken once. What nobody takes is
 * refused where it stands, so no keyword is passed over.
 */

import { exactOfText } from '../../exact.js';
import type { Constant, Shape, Step } from '../../model.js';
import type { Place } from '../../types/place.js';
import { notRead, notYetBuilt } from './source.js';
import type { Read, Rejection, SourceNode, Words } from './source.js';

type NodeOf<K extends SourceNode['kind']> = Extract<SourceNode, { readonly kind: K }>;

/** The kind of schema a family of keywords makes. `undefined` is one it has refused. */
export type ReadFamily = (schema: Keywords) => Shape | undefined;

/** Where the source has a shape, by the steps to it from the one that holds it. */
interface ShapePlace {
  readonly steps: readonly Step[];
  readonly place: Place;
}

/**
 * A shape read, with the place of it and of each shape inside it. A reader that gives a
 * shape gives its places too, so that none is lost without the compiler saying so.
 */
export type ReadShape = (
  node: SourceNode,
) =>
  | Extract<Read<never>, { readonly ok: false }>
  | { readonly ok: true; readonly value: Shape; readonly places: readonly ShapePlace[] };

/** What reading a whole schema shares: its document, its refusals, and how to go deeper. */
export interface Reading {
  readonly root: SourceNode;
  readonly refusals: Rejection[];
  readonly places: ShapePlace[];
  readonly schema: (node: SourceNode, steps: readonly Step[]) => Shape | undefined;
}

function isOf<K extends SourceNode['kind']>(node: SourceNode, kind: K): node is NodeOf<K> {
  return node.kind === kind;
}

export class Keywords {
  readonly node: NodeOf<'object'>;
  readonly reading: Reading;
  /** The steps to the shape this schema makes. */
  readonly steps: readonly Step[];
  readonly #left: Map<string, SourceNode>;

  constructor(node: NodeOf<'object'>, reading: Reading, steps: readonly Step[] = []) {
    this.node = node;
    this.reading = reading;
    this.steps = steps;
    this.#left = new Map(node.members);
  }

  /** A keyword's value, left for whoever takes it. */
  peek(keyword: string): SourceNode | undefined {
    return this.#left.get(keyword);
  }

  take(keyword: string): SourceNode | undefined {
    const value = this.#left.get(keyword);
    this.#left.delete(keyword);
    return value;
  }

  /** Takes a keyword whose value is of one kind. `undefined` is absent, or refused. */
  takeOf<K extends SourceNode['kind']>(keyword: string, kind: K): NodeOf<K> | undefined {
    const value = this.take(keyword);
    return value && this.expect(value, kind);
  }

  /** A node of the kind a keyword must hold, or a refusal. */
  expect<K extends SourceNode['kind']>(node: SourceNode, kind: K): NodeOf<K> | undefined {
    return isOf(node, kind) ? node : this.invalid(node, { says: 'wanted', kind });
  }

  /** Refuses something Castr has not built, where it stands. */
  unbuilt(node: SourceNode, capability: Words, why: Words): undefined {
    this.reading.refusals.push(...notYetBuilt(node, capability, why).error);
  }

  /** Refuses something no schema may say, where it stands. */
  invalid(node: SourceNode, why: Words): undefined {
    this.reading.refusals.push(...notRead(node, 'validity', why).error);
  }

  /** Reads a schema inside this one, which makes the shape these steps lead to from here. */
  inner(node: SourceNode, ...steps: readonly Step[]): Shape | undefined {
    return this.reading.schema(node, [...this.steps, ...steps]);
  }

  /** Says where the source has a shape inside this one that no schema of its own makes. */
  cameFrom({ place }: SourceNode, ...steps: readonly Step[]): void {
    this.reading.places.push({ steps: [...this.steps, ...steps], place });
  }

  refuseTheRest(): void {
    for (const [keyword, value] of this.#left) {
      this.unbuilt(value, { says: 'the keyword', keyword }, 'the reader does not read it here');
    }
  }

  /** A value the schema states, its numbers exact. */
  constant(node: SourceNode): Constant | undefined {
    switch (node.kind) {
      case 'null':
        return { kind: 'null' };
      case 'boolean':
        return { kind: 'boolean', value: node.value };
      case 'string':
        return { kind: 'string', value: node.value };
      case 'number': {
        const value = exactOfText(node.text);
        return value.ok
          ? { kind: 'number', value: value.value }
          : this.unbuilt(node, 'numbers JSON does not write', value.error.why);
      }
      case 'array':
        return { kind: 'array', items: this.#constants(node.items) };
      case 'object':
        return { kind: 'object', members: this.#constantMembers(node.members) };
    }
  }

  #constants(nodes: readonly SourceNode[]): readonly Constant[] {
    return nodes.flatMap((node) => this.constant(node) ?? []);
  }

  #constantMembers(nodes: ReadonlyMap<string, SourceNode>): ReadonlyMap<string, Constant> {
    const members = new Map<string, Constant>();
    for (const [name, node] of nodes) {
      const member = this.constant(node);
      if (member !== undefined) {
        members.set(name, member);
      }
    }
    return members;
  }
}
