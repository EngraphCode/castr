/**
 * Every boundary of Oak's document, in each of the three outputs written from it, is the one
 * the document's JSON states (SPEC-C-1). `boundaries.ts` walks that JSON without the reader.
 */

import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { on } from '../../build-boundary.js';
import type { StatusCode } from '../../model.js';
import { faultsIn, partsOf } from '../../root.js';
import type { Defined, Root } from '../../root.js';
import { closeObjects } from '../close.js';
import { printTemplate } from '../grammar/path-template.js';
import { readDocument } from '../read/boundary.js';
import { readSchema } from '../read/schema.js';
import { readText } from '../read/source.js';
import type { Result } from '../result.js';
import { endpointsOf, writeEndpointsModule } from '../write/endpoints/module.js';
import { writeTypesModule } from '../write/types/module.js';
import { folderOf, loadFrom } from '../write/zod/by-hand.js';
import { writeZodModule } from '../write/zod/module.js';

import { compared, inEndpoints, inTypes, inZod, walk } from './boundaries.js';
import type { Compared, Output, Stated } from './boundaries.js';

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

interface Of<T> {
  readonly types: T;
  readonly zod: T;
  readonly endpoints: T;
}
type Outputs = Of<Compared>;

const folders: string[] = [];

/** Writes the three modules of a root, and loads or compiles each. */
async function written(root: Root): Promise<Of<Output>> {
  const folder = folderOf({
    'types.ts': given(writeTypesModule(root)),
    'zod.mjs': given(writeZodModule(root)),
    'endpoints.ts': given(writeEndpointsModule(root)),
  });
  folders.push(folder);
  const endpoints = given(endpointsOf(root));
  // The module is what is delivered: the value read below is the one it holds.
  expect(await loadFrom(folder, 'endpoints.ts')).toHaveProperty('endpoints', endpoints);
  return {
    types: inTypes(join(folder, 'types.ts')),
    zod: inZod(await loadFrom(folder, 'zod.mjs')),
    endpoints: inEndpoints(endpoints),
  };
}

function comparedWith(stated: readonly Stated[], { types, zod, endpoints }: Of<Output>): Outputs {
  return {
    types: compared(stated, types),
    zod: compared(stated, zod),
    endpoints: compared(stated, endpoints),
  };
}

/** Compares what is written of a root with the JSON. */
async function outputs(text: string, root: Root): Promise<Outputs> {
  return comparedWith(walk(JSON.parse(text)), await written(root));
}

function matched({ types, zod, endpoints }: Outputs): Of<number> {
  return { types: types.matched, zod: zod.matched, endpoints: endpoints.matched };
}

/** What differs, each as its operation. */
function differing({ types, zod, endpoints }: Outputs): Of<unknown> {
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
function swapped(root: Root, name: string, one: StatusCode, other: StatusCode): Root {
  return misread(root, name, (is) => ({
    ...is,
    ...(is.responses && {
      responses: is.responses.map((response) => {
        const code = response.on.status === 'code' ? response.on.code : undefined;
        const to = new Map<number, StatusCode>([
          [one, other],
          [other, one],
        ]).get(code ?? 0);
        return to === undefined ? response : { ...response, on: on(to) };
      }),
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
    const parameter = partsOf(root.definitions.parameter).map((one) =>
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

  it('are found to differ where two paths are swapped', async () => {
    const { entry } = root;
    if (entry.entry !== 'api') {
      throw new Error('the document is no API');
    }
    const itemOf = (template: string) =>
      entry.api.paths?.find(({ path }) => printTemplate(path) === template)?.item;
    const to = new Map([
      ['/subjects', itemOf('/threads')],
      ['/threads', itemOf('/subjects')],
    ]);
    const paths = (entry.api.paths ?? []).map((one) => ({
      ...one,
      item: to.get(printTemplate(one.path)) ?? one.item,
    }));
    const found = await outputs(OAK, {
      ...root,
      entry: { ...entry, api: { ...entry.api, paths } },
    });
    const names = ['getSubjectsGetAllSubjects', 'getThreadsGetAllThreads'];

    expect(differing(found)).toEqual({ types: names, zod: names, endpoints: names });
  });

  it('are found to differ where a method is another', async () => {
    const name = 'getLessonsPostCheckRestrictedLessons';
    const found = await outputs(OAK, {
      ...root,
      definitions: {
        ...root.definitions,
        'path-item': root.definitions['path-item'].map((one) => ({
          ...one,
          is: {
            ...one.is,
            operations: one.is.operations.map((held) =>
              held.method.method === 'post' ? { ...held, method: { method: 'put' } } : held,
            ),
          },
        })),
      },
    });

    expect(differing(found)).toEqual({ types: [name], zod: [name], endpoints: [name] });
  });

  it('are found to differ where a required body is made optional', async () => {
    const name = 'getLessonsPostCheckRestrictedLessons';
    const body = partsOf(root.definitions.body).map((one) => ({
      ...one,
      is: { ...one.is, required: false },
    }));
    expect(body).toHaveLength(1);
    const found = await outputs(OAK, { ...root, definitions: { ...root.definitions, body } });

    expect(differing(found)).toEqual({ types: [name], zod: [], endpoints: [name] });
  });
});

/**
 * "The same in every output" is said only of the facts an output states. Here the walk is
 * changed by one fact at a time, and an output states that fact where it then differs.
 */
describe('the facts of a boundary that each output states', () => {
  type Change = (one: Stated) => Partial<Stated>;
  type Parameters = Stated['parameters'];
  type Answer = Stated['statuses'] extends ReadonlyMap<string, infer A> ? A : never;
  type Carried = Answer['headers'] extends ReadonlyMap<string, infer C> ? C : never;

  const every = <T, U>(map: ReadonlyMap<string, T>, change: (value: T) => U) =>
    new Map([...map].map(([key, value]) => [key, change(value)]));
  const renamed = <T>(map: ReadonlyMap<string, T>): ReadonlyMap<string, T> =>
    new Map([...map].map(([key, value]) => [`${key}-other`, value]));
  const parameters =
    (change: (named: ReadonlyMap<string, Carried>) => ReadonlyMap<string, Carried>): Change =>
    (one) => ({ parameters: every(one.parameters, change) });
  const answers =
    (change: (answer: Answer) => Partial<Answer>): Change =>
    (one) => ({ statuses: every(one.statuses, (answer) => ({ ...answer, ...change(answer) })) });
  const body =
    (change: (body: NonNullable<Stated['body']>) => Partial<NonNullable<Stated['body']>>): Change =>
    (one) => ({ body: one.body && { ...one.body, ...change(one.body) } });
  const named = (content: Answer['content']) => every(content, () => 'another schema');
  const unlike = (carried: Carried): Carried => ({ ...carried, required: !carried.required });
  const moved = (all: Parameters): Parameters =>
    new Map([...all].map(([place, here]) => [`${place}-other`, here]));

  const [all, notZod, onlyEndpoints] = [
    ['types', 'zod', 'endpoints'],
    ['types', 'endpoints'],
    ['endpoints'],
  ];
  const FACTS: readonly (readonly [string, Change, readonly string[], number])[] = [
    ['its name', ({ name }) => ({ name: `${name}-other` }), all, 32],
    ['its path', ({ path }) => ({ path: `${path}/other` }), all, 32],
    ['its method', () => ({ method: 'trace' }), all, 32],
    ['where a parameter is', (one) => ({ parameters: moved(one.parameters) }), all, 27],
    ['a parameter’s name', parameters(renamed), all, 27],
    ['whether a parameter is required', parameters((here) => every(here, unlike)), notZod, 27],
    [
      'the style of a parameter',
      parameters((here) => every(here, (one) => ({ ...one, style: 'other' }))),
      onlyEndpoints,
      27,
    ],
    [
      'whether a parameter is exploded',
      parameters((here) => every(here, (one) => ({ ...one, explode: !one.explode }))),
      onlyEndpoints,
      27,
    ],
    [
      'whether a parameter keeps reserved characters',
      parameters((here) => every(here, (one) => ({ ...one, reserved: !one.reserved }))),
      onlyEndpoints,
      27,
    ],
    ['whether a body is required', body((one) => ({ required: !one.required })), notZod, 1],
    ['a body’s media type', body((one) => ({ content: renamed(one.content) })), all, 1],
    [
      'the schema a body names',
      body((one) => ({ content: named(one.content) })),
      ['types', 'zod'],
      1,
    ],
    ['a status', (one) => ({ statuses: renamed(one.statuses) }), all, 32],
    ['a response’s media type', answers((one) => ({ content: renamed(one.content) })), all, 32],
    [
      'the schema a response names',
      answers((one) => ({ content: named(one.content) })),
      ['types', 'zod'],
      32,
    ],
    ['a header’s name', answers((one) => ({ headers: renamed(one.headers) })), all, 1],
    [
      'whether a header is required',
      answers((one) => ({ headers: every(one.headers, unlike) })),
      notZod,
      1,
    ],
    [
      'the style of a header',
      answers((one) => ({ headers: every(one.headers, (is) => ({ ...is, style: 'other' })) })),
      onlyEndpoints,
      1,
    ],
    ['its security', () => ({ security: [] }), onlyEndpoints, 32],
  ];

  it('are these, over all the operations that have one', async () => {
    const found = await written(rootOf(OAK));
    const stated = walk(JSON.parse(OAK));
    const said = FACTS.map(([fact, change]) => {
      const { types, zod, endpoints } = comparedWith(
        stated.map((one) => ({ ...one, ...change(one) })),
        found,
      );
      const by = Object.entries({ types, zod, endpoints }).filter(([, one]) => one.matched < 32);
      return [fact, by.map(([name]) => name), [...new Set(by.map(([, one]) => 32 - one.matched))]];
    });

    expect(said).toEqual(FACTS.map(([fact, , by, operations]) => [fact, by, [operations]]));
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
