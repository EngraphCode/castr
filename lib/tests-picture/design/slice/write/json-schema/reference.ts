/**
 * A reference from one schema to another, in whichever document holds them both.
 */

import type { DefinitionId } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { definitionAt } from '../../../root.js';
import type { Root } from '../../../root.js';
import { printReference } from '../../grammar/reference.js';
import type { NamedSteps } from '../../grammar/reference.js';
import { notYetBuilt, unexpressible } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import type { JsonSchema } from './scope.js';

/** A reference, and the name of the schema it is to. */
interface Reference {
  readonly name: string;
  readonly schema: JsonSchema;
}

/** A reference to a schema the root names. `stepsTo` says where the document written has it. */
export function writeReference(
  root: Root,
  to: DefinitionId,
  from: ModelPlace,
  stepsTo: (name: string) => NamedSteps,
): Written<Reference> {
  const [step, ...rest] = to.place;
  if (definitionAt(root, 'shape', to) === undefined) {
    return notYetBuilt(from, 'references', 'the document does not hold the target');
  }
  if (step?.step !== 'named' || rest.length > 0) {
    return notYetBuilt(from, 'references', 'the target has no name of its own');
  }
  const { step: _step, name, ...left } = step;
  nothingElse(left);
  const $ref = printReference(stepsTo(name));
  return $ref === undefined
    ? unexpressible(from, 'references', 'no reference can hold half a character')
    : { ok: true, value: { name, schema: { $ref } } };
}
