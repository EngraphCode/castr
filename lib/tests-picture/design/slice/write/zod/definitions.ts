/**
 * The constants of a printed module: one for each shape the document defines, each
 * declared before whatever refers to it, because a constant cannot be read sooner.
 */

import type { Expression, Identifier, Statement } from 'typescript';

import type { DefinitionId, Shape } from '../../../model.js';
import { definitionAt } from '../../../root.js';
import type { Defined, Root } from '../../../root.js';
import { constant, generatedName } from '../../tree.js';
import { mapped, notYetBuilt } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import { writeShape } from './schema.js';
import type { Scope } from './scope.js';

export class DefinitionWriter implements Scope {
  readonly #root: Root;
  readonly #statements: Statement[] = [];
  /** What each definition met so far came to, or that it is still being written. */
  readonly #met = new Map<Defined<'shape'>, Written<Identifier> | 'being written'>();

  constructor(root: Root) {
    this.#root = root;
  }

  /** The declarations made so far, in the order they must stand in. */
  get statements(): readonly Statement[] {
    return this.#statements;
  }

  readonly write = (shape: Shape, at: ModelPlace): Written<Expression> =>
    writeShape(shape, at, this);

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

  #declare(definition: Defined<'shape'>): Written<Identifier> {
    this.#met.set(definition, 'being written');
    const at: ModelPlace = { definition: definition.id, steps: [] };
    const written = mapped(this.write(definition.is, at), (schema) => {
      const name = generatedName();
      this.#statements.push(constant(name, schema, 'internal'));
      return name;
    });
    this.#met.set(definition, written);
    return written;
  }
}
