import { describe, expect, it } from 'vitest';

import { DOCUMENT, NUMBER, STRING } from '../../build.js';
import type { DefinitionId, Step } from '../../model.js';
import { faultsIn } from '../../root.js';
import type { Definitions, Root, RootHeader } from '../../root.js';
import { readDocument } from '../../slice/read/boundary.js';
import { readText } from '../../slice/read/source.js';
import { owedIn } from '../kinds.js';

import { PLACES_AND_ABSENCES } from './places-and-absences.js';

const NOTHING: Definitions = {
  shape: [],
  'path-item': [],
  operation: [],
  parameter: [],
  header: [],
  body: [],
  media: [],
  response: [],
  example: [],
  follow: [],
  callback: [],
  scheme: [],
  tag: [],
};

const MEDIA: readonly Step[] = [
  { step: 'body' },
  {
    step: 'media',
    range: { type: 'multipart', subtype: 'form-data', parameters: new Map() },
  },
];

const X_SIZE: Step = { step: 'header', name: 'X-Size' };

function inMedia(...steps: readonly Step[]): DefinitionId {
  return { resource: DOCUMENT, place: [...MEDIA, ...steps] };
}

/** The faults of a description that defines these things and has no paths. */
function faultsOf(definitions: Partial<Definitions>): readonly string[] {
  const root: Root = {
    entry: {
      entry: 'api',
      api: {
        title: 'An API',
        version: '1',
        servers: [],
        security: [],
        tags: [],
        paths: [],
        webhooks: new Map(),
        extensions: new Map(),
      },
    },
    definitions: { ...NOTHING, ...definitions },
    resources: [{ id: DOCUMENT, dynamicAnchors: new Map() }],
    record: { written: [], unsaid: [] },
  };
  return faultsIn(root).map(({ fault }) => fault);
}

function header(shape: RootHeader['carried'] & { readonly by: 'shape' }): RootHeader {
  return {
    required: false,
    deprecated: false,
    carried: shape,
    examples: new Map(),
    extensions: new Map(),
  };
}

const STYLED = { style: 'simple', explode: false, reserved: false } as const;

function read(fields: object): Pick<Root, 'entry' | 'definitions'> {
  const text = JSON.stringify({
    openapi: '3.1.0',
    info: { title: 'An API', version: '1' },
    ...fields,
  });
  const source = readText(text, 'json');
  const root = source.ok ? readDocument(source.value, () => ({ ok: true, value: STRING })) : source;
  if (!root.ok) {
    throw new Error(JSON.stringify(root.error));
  }
  const { entry, definitions } = root.value;
  return { entry, definitions };
}

describe('P8n: places and absences', () => {
  it('owes these kinds, and no other', () => {
    expect(owedIn(PLACES_AND_ABSENCES)).toEqual([
      'OpenAPI openapi.paths',
      'OpenAPI path-item.$ref',
      'OpenAPI operation.responses',
      'OpenAPI media-type.itemSchema',
      'OpenAPI encoding.headers',
      'OpenAPI text OT-032',
    ]);
  });
});

/** Each of these shows why a kind is owed. The work that builds the group turns it round. */
describe('what P8n is owed for', () => {
  it('two encodings of a body that each have a header X-Size define one thing twice', () => {
    expect(
      faultsOf({
        header: [STRING, NUMBER].map((shape) => ({
          id: inMedia(X_SIZE),
          aliases: [],
          is: header({ by: 'shape', shape, styled: STYLED }),
        })),
      }),
    ).toEqual(['defined twice']);
  });

  it('the shape of a whole content and the shape of each of its values define one thing twice', () => {
    expect(
      faultsOf({
        shape: [STRING, NUMBER].map((is) => ({ id: inMedia(), aliases: [], is })),
      }),
    ).toEqual(['defined twice']);
  });

  it('a description with empty paths reads the same as one with no paths', () => {
    expect(read({ components: {}, paths: {} })).toEqual(read({ components: {} }));
  });

  it('an operation with empty responses reads the same as one that states none', () => {
    const having = (get: object): object => ({ paths: { '/a': { get } } });

    expect(read(having({ responses: {} }))).toEqual(read(having({})));
  });
});
