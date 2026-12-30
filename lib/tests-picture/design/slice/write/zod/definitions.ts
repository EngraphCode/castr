/**
 * The constants of a printed module: one for each shape the document defines, each
 * declared before whatever refers to it, because a constant cannot be read sooner.
 */

import { isIdentifier } from 'typescript';
import type { Expression, Identifier, Statement } from 'typescript';

import type { DefinitionId, Shape } from '../../../model.js';
import { definitionAt } from '../../../root.js';
import type { Defined, Root } from '../../../root.js';
import {
  callMethod,
  constant,
  generatedName,
  identifier,
  memberNode,
  objectNode,
} from '../../tree.js';
import { lookIn } from '../../look.js';
import type { Look } from '../../look.js';
import { allBefore, referredToBy } from '../../referred.js';
import { mapped, notYetBuilt } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import type { Format } from '../registries.js';

import { writeShape } from './schema.js';
import type { Scope } from './scope.js';

export class DefinitionWriter implements Scope, Format<Expression> {
  readonly look: Look;
  readonly #root: Root;
  readonly #statements: Statement[] = [];
  /** What each definition met so far came to, or that it is still being written. */
  readonly #met = new Map<Defined<'shape'>, Written<Identifier> | 'being written'>();

  constructor(root: Root) {
    this.look = lookIn(root);
    this.#root = root;
  }

  /** The declarations made so far, in the order they must stand in. */
  get statements(): readonly Statement[] {
    return this.#statements;
  }

  readonly write = (shape: Shape, at: ModelPlace): Written<Expression> =>
    writeShape(shape, at, this);

  readonly registry = objectNode;

  readonly component = ({ id }: Defined<'shape'>): Written<Expression> =>
    this.refer(id, { definition: id, steps: [] });

  readonly refer = (to: DefinitionId, at: ModelPlace): Written<Identifier> => {
    const definition = definitionAt(this.#root, 'shape', to);
    if (definition === undefined) {
      return notYetBuilt(at, 'references', 'the document does not hold the target');
    }
    const met = this.#met.get(definition);
    if (met === 'being written') {
      return notYetBuilt(at, 'references', 'a shape that holds itself');
    }
    return met ?? this.#declare(definition);
  };

  /** Declares a constant that holds this, for whatever is found at more than one address. */
  readonly share = (value: Expression): Identifier => {
    const name = generatedName();
    this.#statements.push(constant(name, value, 'internal'));
    return name;
  };

  /** The registries are the module's constants, so what is in one is found in it by its keys. */
  readonly again: Format<Expression>['again'] = (_, [registry, ...keys]) =>
    keys.reduce(memberNode, identifier(registry));

  /** Declares a definition, after whatever it refers to and whatever those refer to. */
  #declare(definition: Defined<'shape'>): Written<Identifier> {
    const before = allBefore(
      definition,
      ({ is }) => referredToBy(is).flatMap((to) => definitionAt(this.#root, 'shape', to) ?? []),
      (one) => this.#met.has(one),
    );
    [...before, definition].forEach((one) => this.#met.set(one, 'being written'));
    before.forEach((one) => this.#write(one));
    return this.#write(definition);
  }

  #write(definition: Defined<'shape'>): Written<Identifier> {
    const at: ModelPlace = { definition: definition.id, steps: [] };
    // A schema that only refers to another is a schema of its own, as Zod's `clone` is:
    // were it the same object, a reference to the one would be a reference to the other.
    const written = mapped(this.write(definition.is, at), (schema) =>
      this.share(isIdentifier(schema) ? callMethod(schema, 'clone', []) : schema),
    );
    this.#met.set(definition, written);
    return written;
  }
}
