/** A source connects two things by a bare name: the name is an edge, and no text is looked up. */

import { describe, expect, it } from 'vitest';
import * as z from 'zod';

import type { JsonValue } from '../../refusals/judge.js';
import { at, named } from '../build.js';
import { asStated } from '../evaluate.js';
import type { DefinitionId, Model } from '../model.js';
import { definitionAt, faultsIn, partsOf } from '../root.js';
import type { Kind, Root } from '../root.js';

import { A16, A18, A20, A8, A9 } from './by-name.js';

const FRAGMENTS: Readonly<Record<string, Root>> = { A8, A9, A16, A18, A20 };

/** The name a schema is filed under. */
function nameOf({ place }: DefinitionId): string | undefined {
  const last = place.at(-1);
  return last?.step === 'named' ? last.name : undefined;
}

/** The schemas that refer to this one from a branch of an `allOf`. */
function builtOn(root: Root, name: string): readonly (string | undefined)[] {
  return root.definitions.shape
    .filter(
      ({ is }) =>
        is.kind === 'all' &&
        is.of.some(
          (branch) =>
            branch.kind === 'reference' &&
            branch.edge.target.state === 'resolved' &&
            nameOf(branch.edge.target.to) === name,
        ),
    )
    .map(({ id }) => nameOf(id));
}

describe('a connection by name', () => {
  it.each(Object.entries(FRAGMENTS))('%s holds together', (_name, root) => {
    expect(faultsIn(root)).toEqual([]);
  });

  it.each([
    ['A8', A8, 'scheme'],
    ['A8', A8, 'tag'],
    ['A8', A8, 'operation'],
    ['A9', A9, 'shape'],
    ['A18', A18, 'tag'],
    ['A20', A20, 'shape'],
  ] as const)(
    '%s points at what it names: without it, the edge is found (%#)',
    (_n, root, kind) => {
      const without: Root = {
        ...root,
        definitions: { ...root.definitions, [kind]: root.definitions[kind].slice(0, -1) },
      };
      const found: Kind = kind;

      expect(faultsIn(without)).toContainEqual(
        expect.objectContaining({ fault: 'dangling', kind: found }),
      );
    },
  );

  it('A9 tells the values that choose each schema: those mapped to it, and its name', () => {
    const pet = definitionAt(A9, 'shape', at(named('Pet')))?.is;
    const hint = pet?.kind === 'said' ? pet.said.discriminator : undefined;
    const branches = pet?.kind === 'said' && pet.of.kind === 'one' ? pet.of.of : [];
    const chosenBy = branches.map((branch) => [
      ...[...(hint?.mapping ?? [])]
        .filter(([, mapped]) => JSON.stringify(mapped) === JSON.stringify(branch))
        .map(([value]) => value),
      branch.kind === 'reference' && branch.edge.target.state === 'resolved'
        ? nameOf(branch.edge.target.to)
        : undefined,
    ]);

    expect(chosenBy).toEqual([['Cat'], ['hound', 'Dog']]);
  });

  it('A16 tells the schemas built on a parent, which the parent does not list', () => {
    const pet = definitionAt(A16, 'shape', at(named('Pet')))?.is;

    expect(builtOn(A16, 'Pet')).toEqual(['Cat', 'OtherPet']);
    expect(pet?.kind === 'said' && pet.said.discriminator?.otherwise?.edge.target).toEqual({
      state: 'resolved',
      to: at(named('OtherPet')),
    });
  });

  it('A18 has each variable of its path, and the parameter its link fills, lead to one parameter', () => {
    const [path] = A18.entry.entry === 'api' ? (A18.entry.api.paths ?? []) : [];
    const variables = path?.path.flatMap((part) => (part.part === 'variable' ? [part.name] : []));
    const filled = partsOf(A18.definitions.follow).flatMap(({ is }) => is.parameters);
    const matching = (name: string, location: string | undefined): number =>
      partsOf(A18.definitions.parameter).filter(
        ({ is }) => is.name === name && is.location === location,
      ).length;

    expect(variables?.map((name) => [name, matching(name, 'path')])).toEqual([
      ['name', 1],
      ['ext', 1],
    ]);
    expect(filled.map(({ name, location }) => matching(name, location))).toEqual([1]);
  });

  it('A20 answers as Zod does, and names once the schema that is met twice', () => {
    const Name = z.string();
    const schema = z.object({ first: Name, last: Name });
    const held: Model = {
      entry: at(),
      definitions: A20.definitions.shape.map(({ id, aliases, is }) => ({ id, aliases, shape: is })),
      resources: A20.resources,
      record: A20.record,
    };
    const values: readonly JsonValue[] = [
      { first: 'a', last: 'b' },
      { first: 'a', last: 'b', more: 1 },
      { first: 'a' },
      { first: 'a', last: 1 },
    ];

    expect(
      values.map((value) => {
        const outcome = asStated(held, { present: true, value });
        return outcome.accepted && outcome.produced.present ? outcome.produced.value : 'refused';
      }),
    ).toEqual(
      values.map((value) => {
        const parsed = schema.safeParse(value);
        return parsed.success ? parsed.data : 'refused';
      }),
    );
    expect(A20.definitions.shape.filter(({ id }) => nameOf(id) === 'Name')).toHaveLength(1);
  });
});
