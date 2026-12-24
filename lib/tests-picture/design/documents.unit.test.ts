/**
 * A description of several documents: what each defines is under its own resource, so the
 * model that holds one document holds several, and only what no definition says is added.
 */

import { Ajv } from 'ajv';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';

import type { Api } from './boundary.js';
import type { JsonValue } from '../refusals/judge.js';

import {
  NUMBER,
  STRING,
  all,
  array,
  fields,
  identified,
  inResource,
  named,
  ofObjects,
  ref,
} from './build.js';
import { NOTHING, address } from './build-boundary.js';
import { canonical } from './canonical.js';
import { asStated } from './evaluate.js';
import type { DefinitionId, Model, Shape } from './model.js';
import { faultsIn } from './root.js';
import type { Root } from './root.js';
import { printTemplate } from './slice/grammar/path-template.js';
import { readDocument } from './slice/read/boundary.js';
import { readSchema } from './slice/read/schema.js';
import { readText } from './slice/read/source.js';
import { selectOperations } from './slice/edit/select.js';
import { writeEndpointsModule } from './slice/write/endpoints/module.js';
import { writeJsonSchemas } from './slice/write/json-schema/document.js';
import { writeDocument } from './slice/write/openapi/document.js';
import { writeTypesModule } from './slice/write/types/module.js';
import { writeZodModule } from './slice/write/zod/module.js';

// The two documents of `lib/examples/openapi/multi-file`, at an address, their schemas alone.
const MAIN = 'https://api.example/description/main.yaml';
const PET = 'https://api.example/description/components/pet.yaml';
const MAIN_DOCUMENT = {
  $id: MAIN,
  components: {
    schemas: {
      PetSummary: {
        description: 'Delegates to external schema file to validate sharing behaviour',
        allOf: [{ $ref: './components/pet.yaml#/components/schemas/Pet' }],
      },
      // Not in the example: one name in both documents.
      Pet: { type: 'number' },
    },
  },
};
const PET_DOCUMENT = {
  $id: PET,
  components: {
    schemas: {
      Pet: {
        type: 'object',
        required: ['id', 'name'],
        properties: { id: { type: 'string' }, name: { type: 'string' }, tag: { type: 'string' } },
      },
      PetList: { type: 'array', items: { $ref: '#/components/schemas/Pet' } },
    },
  },
};

const SUMMARY = inResource(MAIN, named('PetSummary'));
const OWN_PET = inResource(MAIN, named('Pet'));
const OTHER_PET = inResource(PET, named('Pet'));
const PET_LIST = inResource(PET, named('PetList'));

const SHAPES: readonly (readonly [DefinitionId, Shape])[] = [
  [
    SUMMARY,
    {
      kind: 'said',
      said: { description: MAIN_DOCUMENT.components.schemas.PetSummary.description },
      of: all(ref(OTHER_PET)),
    },
  ],
  [OWN_PET, NUMBER],
  [
    OTHER_PET,
    {
      kind: 'by-kind',
      kinds: {
        object: {
          fields: fields({ id: STRING, name: STRING, tag: STRING }, ['id', 'name']),
          rest: 'unstated',
        },
      },
    },
  ],
  [PET_LIST, array({ after: ref(OTHER_PET) })],
];

function enteredAt(entry: DefinitionId): Model {
  return {
    entry,
    resources: [MAIN, PET].map((uri) => ({ id: identified(uri), dynamicAnchors: new Map() })),
    record: { written: [], places: [], closed: [], ignored: [] },
    definitions: SHAPES.map(([id, shape]) => ({ id, aliases: [], shape: canonical(shape) })),
  };
}

function accepts(model: Model, value: JsonValue): boolean {
  return asStated(model, { present: true, value }).accepted;
}

describe('a reference from one document to another', () => {
  const ajv = new Ajv2020({ strict: false });
  ajv.addSchema(MAIN_DOCUMENT);
  ajv.addSchema(PET_DOCUMENT);
  const samples: readonly JsonValue[] = [
    { id: 'a', name: 'b' },
    { id: 'a' },
    { id: 1, name: 'b' },
    [],
    [{ id: 'a', name: 'b', tag: 'c' }],
    [{ id: 'a' }],
    [4],
    4,
    'a',
  ];

  it.each([
    [SUMMARY, `${MAIN}#/components/schemas/PetSummary`],
    [OWN_PET, `${MAIN}#/components/schemas/Pet`],
    [OTHER_PET, `${PET}#/components/schemas/Pet`],
    [PET_LIST, `${PET}#/components/schemas/PetList`],
  ])('decides as Ajv does on the documents as they are: %#', (entry, address) => {
    const judged = samples.map((value) => ajv.validate(address, value));
    const decided = samples.map((value) => accepts(enteredAt(entry), value));

    expect(decided).toEqual(judged);
    expect(new Set(decided).size).toBe(2);
  });
});

describe('a document in a dialect of its own', () => {
  it('is the same value as one in another that says the same', () => {
    const shape = ofObjects({
      fields: fields({
        pair: {
          kind: 'by-kind',
          kinds: { array: { positions: [STRING, NUMBER], after: { kind: 'none' } } },
        },
      }),
    });
    const pair = [{ type: 'string' }, { type: 'number' }];
    const draft07 = new Ajv({ strict: false }).compile({
      properties: { pair: { type: 'array', items: pair, additionalItems: false } },
    });
    const draft2020 = new Ajv2020({ strict: false }).compile({
      properties: { pair: { type: 'array', prefixItems: pair, items: false } },
    });
    const entry = inResource(PET, named('Pair'));
    const model: Model = {
      ...enteredAt(entry),
      definitions: [{ id: entry, aliases: [], shape }],
    };

    for (const value of [{ pair: ['a', 1] }, { pair: [1, 'a'] }, { pair: ['a', 1, 2] }, {}]) {
      expect(draft07(value)).toBe(accepts(model, value));
      expect(draft2020(value)).toBe(accepts(model, value));
    }
  });
});

const SOURCE = {
  openapi: '3.1.0',
  info: { title: 'An API', version: '1' },
  servers: [{ url: './test' }],
  paths: {
    '/foo': { get: { operationId: 'foo', responses: { '200': { description: 'Done' } } } },
    '/bar': { get: { operationId: 'bar', responses: { '200': { description: 'Done' } } } },
  },
};

function ofOneDocument(): Root {
  const node = readText(JSON.stringify(SOURCE), 'json');
  const read = node.ok ? readDocument(node.value, (one) => readSchema(one, node.value)) : node;
  if (!read.ok) {
    throw new Error('the document was refused', { cause: read.error });
  }
  return read.value;
}

const OTHER = 'https://api.example/description/other.json';
const OTHER_ITEM = inResource(OTHER, { step: 'path', path: address('/foo') });

/** A second description, with a path of its own that is no path of the API. */
function ofSeveral(): Root {
  const root = ofOneDocument();
  const says: Api = {
    title: 'Another API',
    version: '7',
    servers: [{ address: address('/'), variables: NOTHING, extensions: NOTHING }],
    security: [],
    tags: [],
    paths: [
      {
        path: address('/foo'),
        item: { edge: { kind: 'path-item', target: { state: 'resolved', to: OTHER_ITEM } } },
      },
    ],
    webhooks: NOTHING,
    extensions: NOTHING,
    informationExtensions: NOTHING,
    componentsExtensions: NOTHING,
    pathsExtensions: NOTHING,
  };
  const [entry] = root.resources;
  if (entry === undefined) {
    throw new Error('the document is no resource');
  }
  return {
    ...root,
    resources: [entry, { id: identified(OTHER), dynamicAnchors: new Map() }],
    definitions: {
      ...root.definitions,
      'path-item': [
        ...root.definitions['path-item'],
        {
          id: OTHER_ITEM,
          aliases: [],
          is: { parameters: [], operations: [], extensions: NOTHING },
        },
      ],
    },
    documents: {
      made: 'of several',
      entry: { is: entry.id, from: 'https://device1.example.com' },
      others: [{ is: identified(OTHER), says }],
    },
  };
}

describe('a description of several documents', () => {
  it('holds together, and has the paths of its entry alone', () => {
    const root = ofSeveral();

    expect(faultsIn(root)).toEqual([]);
    expect(
      root.entry.entry === 'api'
        ? root.entry.api.paths?.map(({ path }) => printTemplate(path))
        : [],
    ).toEqual(['/foo', '/bar']);
  });

  it('is at fault where a path of another document leads nowhere', () => {
    const root = ofSeveral();
    const lost: Root = { ...root, definitions: { ...root.definitions, 'path-item': [] } };

    expect(faultsIn(lost)).toContainEqual({
      fault: 'dangling',
      kind: 'path-item',
      to: OTHER_ITEM,
    });
  });

  it('is at fault where a document is no resource, or is there twice', () => {
    const root = ofSeveral();
    const is = identified(OTHER);

    expect(faultsIn({ ...root, resources: root.resources.slice(0, 1) })).toContainEqual({
      fault: 'resource not held',
      resource: is,
    });
    expect(
      faultsIn({ ...root, documents: { made: 'of several', entry: { is }, others: [{ is }] } }),
    ).toEqual([{ fault: 'one document twice', resource: is }]);
  });

  it('keeps what another document says when an operation is dropped', () => {
    const root = ofSeveral();
    const edited = selectOperations(root, {
      which: 'drop',
      operations: [{ by: 'name', name: 'bar' }],
      unused: 'drop',
    });

    expect(edited.ok && edited.value.documents).toEqual(root.documents);
    expect(edited.ok && edited.value.definitions['path-item'].map(({ id }) => id)).toContainEqual(
      OTHER_ITEM,
    );
  });
});

describe('every writer', () => {
  const writers = {
    endpoints: writeEndpointsModule,
    'JSON Schema': writeJsonSchemas,
    OpenAPI: (root: Root) => writeDocument(root, () => ({ ok: true, value: {} })),
    types: writeTypesModule,
    Zod: writeZodModule,
  };
  const gotAt = (root: Root): Root => {
    const [entry] = root.resources;
    return entry === undefined
      ? root
      : { ...root, documents: { made: 'of one', entry: { is: entry.id, from: MAIN } } };
  };

  it.each(Object.entries(writers))('%s refuses what is said of documents', (_name, write) => {
    const told = [ofSeveral(), gotAt(ofOneDocument())].map((root) => {
      const written = write(root);
      return written.ok ? [] : written.error.map(({ kind, why }) => [kind, why.of]);
    });

    expect(write(ofOneDocument()).ok).toBe(true);
    expect(told[0]).toContainEqual(['NOT-YET-BUILT', 'documents']);
    expect(told[1]).toEqual([['NOT-YET-BUILT', 'documents']]);
  });
});
