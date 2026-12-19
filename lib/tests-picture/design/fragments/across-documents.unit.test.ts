/** A reference leaves its document, its resource or its kind: the model says which it reaches. */

import { describe, expect, it } from 'vitest';

import type { JsonValue } from '../../refusals/judge.js';
import { DOCUMENT, EVERY, at, inResource, named } from '../build.js';
import { asStated } from '../evaluate.js';
import type { Model } from '../model.js';
import { definitionAt, faultsIn, partAt } from '../root.js';
import type { Root } from '../root.js';

import { A15, A17, A19, A7 } from './across-documents.js';

const FRAGMENTS: Readonly<Record<string, Root>> = { A7, A15, A17, A19 };
const S = { step: 'part', kind: 'scheme', name: 'S' } as const;

describe('a reference across documents', () => {
  it.each(Object.entries(FRAGMENTS))('%s holds together', (_name, root) => {
    expect(faultsIn(root)).toEqual([]);
  });

  it('A7 says which document its schema is in, and is at fault without it', () => {
    const without: Root = { ...A7, definitions: { ...A7.definitions, shape: [] } };

    expect(faultsIn(without)).toEqual([
      { fault: 'dangling', kind: 'shape', to: inResource('./schemas.json', named('Pet')) },
    ]);
  });

  it('A15 holds what its own dialect means, and where its own base leads', () => {
    const entry = inResource('https://example.com/legacy');
    const held: Model = {
      entry,
      definitions: A15.definitions.shape.map(({ id, aliases, is }) => ({ id, aliases, shape: is })),
      resources: A15.resources,
      record: A15.record,
    };
    const accepts = (value: JsonValue): boolean =>
      asStated(held, { present: true, value }).accepted;

    // Draft-07 ignores `maxLength` beside a reference.
    expect(accepts({ n: 'longer than three' })).toBe(true);
    expect(accepts({ n: 1 })).toBe(false);
    expect(definitionAt(A15, 'shape', entry)?.aliases).toEqual([
      { kind: 'component', name: 'Legacy', in: DOCUMENT },
    ]);
  });

  it('A17 takes the scheme of the entry, holds the other, and says a reader may differ', () => {
    const [operation] = A17.definitions.operation;
    const [[asked] = []] = operation?.is.security ?? [];
    const named = [at(S), inResource('other.json', S)].map(
      (id) => partAt(A17, 'scheme', id)?.is.by,
    );

    expect(asked?.scheme.target).toEqual({ state: 'resolved', to: at(S) });
    expect(operation?.id.resource).toEqual({ resource: 'identified', as: 'other.json' });
    expect(named).toEqual([
      { scheme: 'http', name: 'bearer' },
      { scheme: 'http', name: 'basic' },
    ]);
    expect(A17.record.unsettled?.map(({ construct }) => construct)).toEqual([
      'a name used outside the entry',
    ]);
  });

  it('A19 holds two things of one place, each in the list of its kind', () => {
    const id = at(named('E'));

    expect(definitionAt(A19, 'shape', id)?.is).toEqual(EVERY);
    expect(definitionAt(A19, 'path-item', id)?.is.operations).toEqual([]);
    expect(A19.record.unsettled).toEqual([{ of: id, construct: 'one value read as two kinds' }]);
  });
});
