/**
 * Every boundary of Oak's document, in each of the three outputs written from it, is the one
 * the document's JSON states (SPEC-C-1). `boundaries.ts` walks that JSON without the reader.
 */

import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { faultsIn } from '../../root.js';
import type { Defined, Root } from '../../root.js';
import { closeObjects } from '../close.js';
import { readDocument } from '../read/boundary.js';
import { readSchema } from '../read/schema.js';
import { readText } from '../read/source.js';
import type { Result } from '../read/source.js';
import { endpointsOf, writeEndpointsModule } from '../write/endpoints/module.js';
import { writeTypesModule } from '../write/types/module.js';
import { folderOf, loadFrom } from '../write/zod/by-hand.js';
import { writeZodModule } from '../write/zod/module.js';

import { compared, inEndpoints, inTypes, inZod, walk } from './boundaries.js';
import type { Compared } from './boundaries.js';

const OAK = readFileSync(
  new URL(
    '../../../../tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json',
    import.meta.url,
  ),
  'utf8',
);

function given<T>(result: Result<T, unknown>): T {
  if (!result.ok) {
    throw new Error('refused', { cause: result.error });
  }
  return result.value;
}

function rootOf(text: string): Root {
  const source = given(readText(text, 'json'));
  const { root } = given(
    closeObjects(given(readDocument(source, (node) => readSchema(node, source)))),
  );
  expect(faultsIn(root)).toEqual([]);
  return root;
}

interface Outputs {
  readonly types: Compared;
  readonly zod: Compared;
  readonly endpoints: Compared;
}

const folders: string[] = [];

/** Writes the three modules of a root, loads or compiles each, and compares it with the JSON. */
async function outputs(text: string, root: Root): Promise<Outputs> {
  const folder = folderOf({
    'types.ts': given(writeTypesModule(root)),
    'zod.mjs': given(writeZodModule(root)),
    'endpoints.ts': given(writeEndpointsModule(root)),
  });
  folders.push(folder);
  const endpoints = given(endpointsOf(root));
  // The module is what is delivered: the value read below is the one it holds.
  expect(await loadFrom(folder, 'endpoints.ts')).toHaveProperty('endpoints', endpoints);
  const stated = walk(JSON.parse(text));
  return {
    types: compared(stated, inTypes(join(folder, 'types.ts'))),
    zod: compared(stated, inZod(await loadFrom(folder, 'zod.mjs'))),
    endpoints: compared(stated, inEndpoints(endpoints)),
  };
}

function matched({ types, zod, endpoints }: Outputs): Readonly<Record<keyof Outputs, number>> {
  return { types: types.matched, zod: zod.matched, endpoints: endpoints.matched };
}

/** What differs, each as its operation. */
function differing({ types, zod, endpoints }: Outputs): Readonly<Record<keyof Outputs, unknown>> {
  return { types: types.differing, zod: zod.differing, endpoints: endpoints.differing };
}

/** The root with one operation changed, as if the reader had read it wrong. */
function misread(
  root: Root,
  name: string,
  change: (is: Defined<'operation'>['is']) => Defined<'operation'>['is'],
): Root {
  const operation = root.definitions.operation.map((one) =>
    one.is.name === name ? { ...one, is: change(one.is) } : one,
  );
  expect(operation).not.toEqual(root.definitions.operation);
  return { ...root, definitions: { ...root.definitions, operation } };
}

/** Two of an operation's statuses, each with the other's response. */
function swapped(root: Root, name: string, one: number, other: number): Root {
  return misread(root, name, (is) => ({
    ...is,
    responses: is.responses.map((response) => {
      const code = response.on.status === 'code' ? response.on.code : undefined;
      const to = new Map([
        [one, other],
        [other, one],
      ]).get(code ?? 0);
      return to === undefined ? response : { ...response, on: { status: 'code', code: to } };
    }),
  }));
}

afterAll(() => {
  folders.forEach((folder) => {
    rmSync(folder, { recursive: true, force: true });
  });
});

describe("the boundaries of Oak's document", () => {
  const root = rootOf(OAK);

  it('are the same in every output, for each of its 32 operations', async () => {
    const found = await outputs(OAK, root);
    console.table(matched(found));

    expect(walk(JSON.parse(OAK))).toHaveLength(32);
    expect(differing(found)).toEqual({ types: [], zod: [], endpoints: [] });
    expect(matched(found)).toEqual({ types: 32, zod: 32, endpoints: 32 });
  });

  it('are found to differ where a redirect and a refusal are swapped', async () => {
    const name = 'getAssetsGetLessonAsset';
    const found = await outputs(OAK, swapped(root, name, 302, 400));

    expect(differing(found)).toEqual({ types: [name], zod: [name], endpoints: [name] });
  });

  it('are found to differ where two statuses of one media type are swapped', async () => {
    const name = 'getSubjectsGetSubject';
    const found = await outputs(OAK, swapped(root, name, 200, 404));

    // An endpoint says the media types of a status and not the schema, so there they are alike.
    expect(differing(found)).toEqual({ types: [name], zod: [name], endpoints: [] });
  });

  it('are found to differ where a required parameter is made optional', async () => {
    const name = 'searchTranscriptsSearchTranscripts';
    const parameter = root.definitions.parameter.map((one) =>
      one.id.place.some(
        (step) =>
          step.step === 'path' &&
          step.path.some((part) => part.part === 'text' && part.text === '/search/transcripts'),
      )
        ? { ...one, is: { ...one.is, required: false } }
        : one,
    );
    expect(parameter).not.toEqual(root.definitions.parameter);
    const found = await outputs(OAK, {
      ...root,
      definitions: { ...root.definitions, parameter },
    });

    // The Zod module holds schemas only, and does not say what is required.
    expect(differing(found)).toEqual({ types: [name], zod: [], endpoints: [name] });
  });
});

describe('security, which Oak states as one scheme for every operation', () => {
  const SMALL = JSON.stringify({
    openapi: '3.1.0',
    info: { title: 'Two ways in', version: '1' },
    security: [{ first: [] }],
    paths: {
      '/both': {
        get: {
          operationId: 'both',
          security: [{ first: [], second: [] }, { second: [] }],
          responses: { 200: { description: 'Done' } },
        },
      },
      '/api': { get: { operationId: 'api', responses: { 200: { description: 'Done' } } } },
      '/open': {
        get: { operationId: 'open', security: [], responses: { 200: { description: 'Done' } } },
      },
    },
    components: {
      securitySchemes: {
        first: { type: 'http', scheme: 'basic' },
        second: { type: 'http', scheme: 'bearer' },
      },
    },
  });

  it('is any one of its requirements, each of which needs all its schemes', async () => {
    expect(walk(JSON.parse(SMALL)).map(({ name, security }) => [name, security])).toEqual([
      [
        'both',
        [
          new Map([
            ['first', []],
            ['second', []],
          ]),
          new Map([['second', []]]),
        ],
      ],
      ['api', [new Map([['first', []]])]],
      ['open', []],
    ]);
    expect(matched(await outputs(SMALL, rootOf(SMALL)))).toEqual({
      types: 3,
      zod: 3,
      endpoints: 3,
    });
  });

  it('is found to differ where all of two schemes is read as either', async () => {
    const wrong = misread(rootOf(SMALL), 'both', (is) => ({
      ...is,
      security: is.security?.flatMap((all) => all.map((one) => [one])) ?? [],
    }));

    // Neither other output says anything of security.
    expect(differing(await outputs(SMALL, wrong))).toEqual({
      types: [],
      zod: [],
      endpoints: ['both'],
    });
  });
});
