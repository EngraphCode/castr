/**
 * The names a document files things under, and what is found by one.
 *
 * Only a component's name is here: the name of its place in the document, or an alias that
 * says it is one. An anchor, an identifier and a name in another document are other names, and
 * a text that is one of those finds nothing here.
 */

import { isDeepStrictEqual } from 'node:util';

import type { DefinitionId, ResourceId } from './model.js';
import { positionsOf } from './positions.js';
import type { Alias } from './types/alias.js';

/** Whatever is defined, as far as what it is called. */
interface Called {
  readonly id: DefinitionId;
  readonly aliases: readonly Alias[];
}

function nameOfPlace({ place, resource }: DefinitionId, document: ResourceId): readonly string[] {
  const [step, ...deeper] = place;
  const isFiled = step?.step === 'named' || step?.step === 'part';
  return isFiled && deeper.length === 0 && isDeepStrictEqual(resource, document) ? [step.name] : [];
}

/** Each name one document files a definition under, once. */
function namesIn(document: ResourceId, { id, aliases }: Called): ReadonlySet<string> {
  const others = aliases.flatMap((one) =>
    one.kind === 'component' && isDeepStrictEqual(one.in, document) ? [one.name] : [],
  );
  return new Set([...nameOfPlace(id, document), ...others]);
}

/**
 * Which of some definitions a document files under a name. It is how the value of a
 * discriminator that is in no mapping finds a schema (OpenAPI, the Discriminator Object).
 */
export function filedUnder<T extends Called>(
  definitions: readonly T[],
  name: string,
  document: ResourceId,
): T | undefined {
  return definitions.find((one) => namesIn(document, one).has(name));
}

/** The names one document files two of some definitions under. */
export function namesOfTwo(
  definitions: readonly Called[],
  document: ResourceId,
): ReadonlySet<string> {
  // Two of one identity are told of as that.
  const each = definitions.filter(({ id }, index) => positionsOf(definitions, id)[0] === index);
  const met = new Set<string>();
  const again = new Set<string>();
  for (const name of each.flatMap((one) => [...namesIn(document, one)])) {
    (met.has(name) ? again : met).add(name);
  }
  return again;
}
