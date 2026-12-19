/**
 * One schema object while it is read: its keywords, each taken once. What nobody takes is
 * refused where it stands, so no keyword is passed over.
 */

import { exactOfText } from '../../exact.js';
import type { Constant, Shape } from '../../model.js';
import { notRead, notYetBuilt } from './source.js';
import type { Rejection, SourceNode, Words } from './source.js';

type NodeOf<K extends SourceNode['kind']> = Extract<SourceNode, { readonly kind: K }>;

/** The kind of schema a family of keywords makes. `undefined` is one it has refused. */
export type ReadFamily = (schema: Keywords) => Shape | undefined;

/** What reading a whole schema shares: its document, its refusals, and how to go deeper. */
export interface Reading {
  readonly root: SourceNode;
  readonly refusals: Rejection[];
  readonly schema: (node: SourceNode) => Shape | undefined;
}

function isOf<K extends SourceNode['kind']>(node: SourceNode, kind: K): node is NodeOf<K> {
  return node.kind === kind;
}

export class Keywords {
  readonly node: NodeOf<'object'>;
  readonly reading: Reading;
  readonly #left: Map<string, SourceNode>;

  constructor(node: NodeOf<'object'>, reading: Reading) {
    this.node = node;
    this.reading = reading;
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
