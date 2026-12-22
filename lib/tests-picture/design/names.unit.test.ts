/**
 * What a definition is called, and what is defined under a name: each case is one where two
 * documents of different meaning had one value, or one document had none.
 */

import { describe, expect, it } from 'vitest';

import { NOTHING, address, described, method, use as useOf } from './build-boundary.js';
import { DOCUMENT, STRING, at, filedAs, identified, inResource, named } from './build.js';
import type { DefinitionId, Edge, Resource } from './model.js';
import { filedUnder } from './names.js';
import { definitionAt, faultsIn, reachedBy } from './root.js';
import type { Filed, Root } from './root.js';
import { boundariesOf, parametersInForce } from './boundaries.js';
import type { Boundaries, Parameter } from './boundary.js';
import { OPERATION, describing, edge, filed, getAt, one, path, use } from './fragments/build.js';
import { renderRefusal } from './slice/render/refusal.js';
import { writeEndpointsModule } from './slice/write/endpoints/module.js';
import { writeJsonSchemas } from './slice/write/json-schema/document.js';
import { writeDocument } from './slice/write/openapi/document.js';
import { writeTypesModule } from './slice/write/types/module.js';
import { writeZodModule } from './slice/write/zod/module.js';

const CAT = inResource('https://example.com/cat');

describe('a name a source gave a definition', () => {
  const filedWith = (...aliases: Filed<'shape'>['aliases']): Root =>
    describing({}, { shape: [one(CAT, STRING, ...aliases)] }, [DOCUMENT, CAT.resource]);
  const anchored = filedWith(filedAs('Cat'), { kind: 'anchor', name: 'Feline' });

  it('says whether it is a component or an anchor, so the two exchanged are another value', () => {
    expect(anchored).not.toEqual(filedWith(filedAs('Feline'), { kind: 'anchor', name: 'Cat' }));
  });

  it('is found by the value of a discriminator only where it is a component of that document', () => {
    const other = identified('other.json');

    expect(filedUnder(anchored.definitions.shape, 'Cat', DOCUMENT)?.id).toEqual(CAT);
    expect(filedUnder(anchored.definitions.shape, 'Feline', DOCUMENT)).toBeUndefined();
    expect(filedUnder(anchored.definitions.shape, 'Cat', other)).toBeUndefined();
    expect(
      filedUnder(filedWith({ kind: 'identifier', uri: 'Cat' }).definitions.shape, 'Cat', DOCUMENT),
    ).toBeUndefined();
  });

  it('is found as well where the definition is in the document itself', () => {
    const root = describing({}, { shape: [one(at(named('Pet')), STRING)] });

    expect(filedUnder(root.definitions.shape, 'Pet', DOCUMENT)?.id).toEqual(at(named('Pet')));
    expect(filedUnder(root.definitions.shape, 'Pet', CAT.resource)).toBeUndefined();
  });

  it('is of one thing of its kind in one document, and may be of another in another', () => {
    const OTHER = identified('other.json');
    const pet = at(named('Pet'));
    const both = (where = DOCUMENT): Root =>
      describing({}, { shape: [one(pet, STRING), one(CAT, STRING, filedAs('Pet', where))] }, [
        DOCUMENT,
        CAT.resource,
        OTHER,
      ]);

    expect(faultsIn(both())).toEqual([
      { fault: 'one name for two', kind: 'shape', name: 'Pet', in: DOCUMENT },
    ]);
    expect(faultsIn(both(OTHER))).toEqual([]);
  });

  it('is in a document the description holds', () => {
    const lost = identified('lost.json');

    expect(faultsIn(filedWith(filedAs('Cat', lost)))).toEqual([
      { fault: 'resource not held', resource: lost },
    ]);
  });
});

describe('a resource', () => {
  it('of no known address is no resource of any address, whatever that says', () => {
    expect(DOCUMENT).not.toEqual(identified('the document'));
    expect(DOCUMENT).not.toEqual(identified('of no known address'));
    expect(Object.keys(DOCUMENT)).toEqual(['resource']);
  });

  it('that declares vocabularies is refused by each writer, and is not one that declares none', () => {
    const plain: Resource = { id: DOCUMENT, dynamicAnchors: NOTHING };
    const vocabularies = new Map([['https://json-schema.org/draft/2020-12/vocab/core', true]]);
    const root = describing({}, {});

    expect({ ...plain, vocabularies: NOTHING }).not.toEqual(plain);
    expect(refusalsOf(root)).toEqual([[], [], [], [], []]);
    expect(refusalsOf({ ...root, resources: [{ ...plain, vocabularies }] })).toEqual(
      [1, 2, 3, 4, 5].map(() => [
        'NOT-YET-BUILT: resources, at the document: it declares vocabularies',
      ]),
    );
  });
});

describe('a thing its document does not declare', () => {
  type Target = Extract<Edge['target'], { readonly state: 'undeclared' }>;
  const byName: Target = { state: 'undeclared', called: { by: 'name', name: 'next.json' } };
  const byReference: Target = {
    state: 'undeclared',
    called: { by: 'reference', reference: 'next.json' },
  };

  it('is named by a link or referred to, and the two are two values that hold together', () => {
    const link = (target: Target): Root =>
      describing(
        {},
        {
          follow: [
            one(at(filed('follow', 'next')), {
              operation: { kind: 'operation', target },
              parameters: [],
              extensions: NOTHING,
            }),
          ],
        },
      );

    expect(link(byName)).not.toEqual(link(byReference));
    expect([link(byName), link(byReference)].flatMap(faultsIn)).toEqual([]);
  });

  it('is a tag only by its name, as OpenAPI has no other way to say it', () => {
    const { item, get } = getAt({ step: 'path', path: address('/') });
    const tagged = (target: Target): Root =>
      describing(
        { paths: [path('/', item)] },
        {
          'path-item': [
            one(item, {
              parameters: [],
              operations: [{ method: method('get'), operation: use('operation', get) }],
              extensions: NOTHING,
            }),
          ],
          operation: [one(get, { ...OPERATION, tags: [{ kind: 'tag', target }] })],
        },
      );
    const said =
      'UNEXPRESSIBLE: a tag, at the document > the path / > get: it is referred to, and not named';

    expect(refusalsOf(tagged(byName)).at(-1)).not.toContain(said);
    expect(refusalsOf(tagged(byReference)).at(-1)).toContain(said);
  });
});

/** What each writer refuses of a document, as a person reads it. */
function refusalsOf(root: Root): readonly (readonly string[])[] {
  return [
    writeZodModule(root),
    writeJsonSchemas(root),
    writeTypesModule(root),
    writeEndpointsModule(root),
    writeDocument(root, () => ({ ok: true, value: {} })),
  ].map((written) => (written.ok ? [] : written.error.map(renderRefusal)));
}

describe('a component that is a use of another, with words of its own', () => {
  const KEY = at(filed('scheme', 'Key'));
  const PARTNER = at(filed('scheme', 'Partner'));
  const SCHEME = {
    description: 'Any key.',
    deprecated: false,
    by: { scheme: 'http', name: 'basic' },
    extensions: NOTHING,
  } as const;
  const partner = (of: DefinitionId, words?: string): Filed<'scheme'> => ({
    id: PARTNER,
    aliases: [],
    uses: {
      ...use('scheme', of),
      ...(words !== undefined && { instead: { description: words } }),
    },
  });
  const withPartner = (...more: readonly Filed<'scheme'>[]): Root =>
    describing(
      { security: [[{ scheme: edge('scheme', PARTNER), asks: [] }]] },
      { scheme: [one(KEY, SCHEME), ...more] },
    );
  const root = withPartner(partner(KEY, 'A partner’s key.'));

  it('is a definition an edge leads to, and the other keeps its own words', () => {
    expect(faultsIn(root)).toEqual([]);
    expect(definitionAt(root, 'scheme', PARTNER)).toEqual(partner(KEY, 'A partner’s key.'));
    expect(definitionAt(root, 'scheme', PARTNER)?.is).toBeUndefined();
    expect(definitionAt(root, 'scheme', KEY)?.is?.description).toBe('Any key.');
  });

  it('leads to that part, which is then as the last words given say', () => {
    const used = { edge: edge('scheme', PARTNER) };
    const key = one<'scheme'>(KEY, SCHEME);
    const said = { ...SCHEME, description: 'A partner’s key.' };
    const own = { ...used, instead: { description: 'Its own words.' } };

    expect(reachedBy(root, used)).toEqual({ part: key, is: said });
    expect(reachedBy(root, own)?.is.description).toBe('Its own words.');
    expect(reachedBy(root, { edge: edge('scheme', KEY) })).toEqual({ part: key, is: SCHEME });
    expect(reachedBy(withPartner(partner(PARTNER, 'Round.')), used)).toBeUndefined();
    expect(reachedBy(withPartner(), used)).toBeUndefined();
  });

  it('cannot be a part and a use of one at once', () => {
    const both = { ...one<'scheme'>(KEY, SCHEME), uses: use('scheme', PARTNER) };

    // @ts-expect-error: what is filed is one or the other.
    const filedTwice: Filed<'scheme'> = both;

    expect(filedTwice).toBe(both);
  });

  it('leads somewhere, as any other use does', () => {
    const lost = at(filed('scheme', 'Lost'));

    expect(faultsIn(withPartner(partner(lost, 'Words.')))).toEqual([
      { fault: 'dangling', kind: 'scheme', to: lost },
    ]);
  });

  it('is not what an alias says, and does not come back to itself', () => {
    const id = PARTNER;

    expect(faultsIn(withPartner(partner(KEY)))).toEqual([
      { fault: 'only another name', kind: 'scheme', id },
    ]);
    expect(faultsIn(withPartner(partner(PARTNER, 'Words.')))).toEqual([
      { fault: 'use of itself', kind: 'scheme', id },
    ]);
  });

  it('is refused by every writer at its place, and never left out', () => {
    const said = 'NOT-YET-BUILT: a use of a part, at the document > the scheme Partner: ';
    const refused = refusalsOf(root);

    expect(refused).toHaveLength(5);
    for (const each of refused) {
      expect(each.some((text) => text.startsWith(said))).toBe(true);
    }
  });

  it('gives whoever uses it the part, by its own words and then those of the use', () => {
    const place = (name: string): DefinitionId => at(named(name));
    const page: Parameter = {
      name: 'page',
      location: 'query',
      description: 'Any page.',
      required: false,
      deprecated: false,
      mayBeEmpty: false,
      carried: {
        by: 'shape',
        shape: STRING,
        styled: { style: 'form', explode: true, reserved: false },
      },
      examples: NOTHING,
      extensions: NOTHING,
    };
    const item = {
      parameters: [useOf('parameter', place('first'))],
      operations: [
        {
          method: { method: 'get' },
          operation: useOf('operation', place('read')),
        },
      ],
      extensions: NOTHING,
    } as const;
    const model: Boundaries = {
      ...described(
        { paths: [{ path: address('/'), item: useOf('path-item', place('item')) }] },
        [],
      ),
      parts: [
        { id: place('item'), aliases: [], part: { part: 'path-item', is: item } },
        { id: place('read'), aliases: [], part: { part: 'operation', is: OPERATION } },
        { id: place('page'), aliases: [], part: { part: 'parameter', is: page } },
        {
          id: place('first'),
          aliases: [],
          part: {
            part: 'used',
            use: {
              ...useOf('parameter', place('page')),
              instead: { description: 'The first page.' },
            },
          },
        },
      ],
    };
    const [read] = boundariesOf(model);

    expect(read && parametersInForce(model, read)).toEqual([
      { ...page, description: 'The first page.' },
    ]);
  });
});
