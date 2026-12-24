/**
 * What every writer of a part of an OpenAPI document shares: the document written from,
 * which of its definitions have been written, what was refused, and the ways to put a
 * value together. What is made is a JSON value, and never text.
 */

import { isDeepStrictEqual } from 'node:util';

import type { Use } from '../../../boundary.js';
import type { JsonValue } from '../../../../refusals/judge.js';
import type { DefinitionId, Shape, Step } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { resolvedIn } from '../../../shapes.js';
import type { Nothing } from '../../../nothing-else.js';
import { definitionAt, isPart, partsOf } from '../../../root.js';
import type { Defined, Filed, Kind, Reused, Root } from '../../../root.js';
import { refusedOfAny } from '../documents.js';
import { notYetBuilt, refuseOthers, unexpressible } from '../refusal.js';
import type { ModelPlace, Written, WriterRefusal } from '../refusal.js';

/** Writes the schema a shape is. The writer of shapes is not this one's concern. */
export type WriteShape = (shape: Shape, at: ModelPlace) => Written<JsonValue>;

type Fact = Root['record']['unsaid'][number]['fact'];

/** An object of the members that are stated. */
export function object(members: Readonly<Record<string, JsonValue | undefined>>): JsonValue {
  return objectOf(Object.entries(members));
}

/** An object of the members that are stated, under names the document gives. */
export function objectOf(
  members: readonly (readonly [string, JsonValue | undefined])[],
): JsonValue {
  return Object.fromEntries(
    members.flatMap(([name, value]) => (value === undefined ? [] : [[name, value] as const])),
  );
}

export function placeOf(definition: DefinitionId): ModelPlace {
  return { definition, steps: [] };
}

/** Whether a field of a part says nothing: it is not there, or is a list or map of nothing. */
function saysNothing(value: unknown): boolean {
  return (
    value === undefined ||
    (value instanceof Map && value.size === 0) ||
    (Array.isArray(value) && value.length === 0)
  );
}

/**
 * Keeps what is written of one document and every refusal met. A value given in place of
 * one that was refused is never seen: `result` gives the refusals instead.
 */
export class Writing {
  readonly root: Root;
  readonly #writeShape: WriteShape;
  readonly #refusals: WriterRefusal[] = [];
  readonly #written = new Set<Defined<Kind>>();

  constructor(root: Root, writeShape: WriteShape) {
    this.root = root;
    this.#writeShape = writeShape;
  }

  result(value: JsonValue): Written<JsonValue> {
    const [first, ...rest] = this.#refusals;
    return first === undefined ? { ok: true, value } : { ok: false, error: [first, ...rest] };
  }

  shape(shape: Shape, at: ModelPlace): JsonValue {
    const written = this.#writeShape(shape, at);
    if (written.ok) {
      return written.value;
    }
    this.#refusals.push(...written.error);
    return null;
  }

  /**
   * The part a use points at, where it stands in the place it is used from: it is written
   * there. One that stands elsewhere is shared, and is refused.
   */
  part<K extends Kind>(
    kind: K,
    { edge, instead, ...unused }: Use<K>,
    holder: DefinitionId,
    ...steps: readonly Step[]
  ): Defined<K> | undefined {
    const at = placeOf(holder);
    this.others(at, 'a use of a part', { instead }, unused);
    const { kind: _kind, target, ...left } = edge;
    nothingElse(left);
    const to = resolvedIn(target);
    const found: Defined<K> | Reused<K> | undefined = to && definitionAt(this.root, kind, to);
    const here = { ...holder, place: [...holder.place, ...steps] };
    if (found === undefined || !isPart(found) || !isDeepStrictEqual(found.id, here)) {
      this.owed(at, 'a part that stands elsewhere', kind);
      return undefined;
    }
    this.write(found);
    return found;
  }

  /** Says that a definition is written, and refuses the names that have no writing. */
  write(definition: Defined<Kind>): void {
    this.#written.add(definition);
    const { id, aliases, is: _is, ...left } = definition;
    this.others(placeOf(id), 'a definition', { aliases }, left);
  }

  /** Refuses what no writer says yet of a description as a whole. */
  refuseTheWhole(): void {
    refusedOfAny(this.root).forEach((refused) => {
      this.#refuse(refused);
    });
  }

  /** Refuses each definition that nothing written has used, so that none is dropped. */
  refuseUnwritten(): void {
    const all: readonly Filed<Kind>[] = Object.values(this.root.definitions).flat();
    // A use filed as a part is, is refused already.
    for (const definition of partsOf(all)) {
      if (!this.#written.has(definition)) {
        this.owed(placeOf(definition.id), 'a definition', 'nothing written uses it');
      }
    }
  }

  /**
   * A fact of a part, or nothing where it is what a source that leaves it unsaid means and
   * the record says this one did.
   */
  fact<T extends JsonValue>(of: DefinitionId, fact: Fact, value: T, unsaid: T): T | undefined {
    const left = this.root.record.unsaid.some(
      (one) => one.fact === fact && isDeepStrictEqual(one.of, of),
    );
    return left && isDeepStrictEqual(value, unsaid) ? undefined : value;
  }

  /**
   * Refuses each field of a part that says something and that its writer does not write.
   * `left` is what the writer did not name, as `refuseOthers` has it.
   */
  others(at: ModelPlace, part: string, others: object, left: Nothing): void {
    const stated = Object.entries(others).filter(([, value]) => !saysNothing(value));
    for (const refused of refuseOthers(at, part, Object.fromEntries(stated), left)) {
      this.#refuse(refused);
    }
  }

  owed(at: ModelPlace, capability: string, why: string): void {
    this.#refuse(notYetBuilt(at, capability, why));
  }

  /** Refuses what OpenAPI 3.1 has no way to say. */
  unsayable(at: ModelPlace, capability: string, why: string): void {
    this.#refuse(unexpressible(at, capability, why));
  }

  #refuse(refused: Written<never>): void {
    this.#refusals.push(...(refused.ok ? [] : refused.error));
  }
}
