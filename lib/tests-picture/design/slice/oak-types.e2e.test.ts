/**
 * Oak's whole document, in Zod and in types: the two modules say the same of every schema,
 * and a client of `openapi-fetch` can use the one while a consumer looks inside the other.
 *
 * What there is to compare comes from the raw document, so a schema that both modules lost
 * is missed by neither reading. Each misuse of the client must be refused, and each way of
 * breaking a module must be seen, because a comparison that nothing fails proves nothing.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  SyntaxKind,
  factory,
  isLiteralTypeNode,
  isNumericLiteral,
  isPropertyAccessExpression,
  isPropertySignature,
  isTypeLiteralNode,
} from 'typescript';
import type { Node, Program } from 'typescript';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';

import { faultsIn } from '../root.js';

import { closeObjects } from './close.js';
import { MODES, broken } from './proof/agree.js';
import type { Change } from './proof/agree.js';
import {
  compared,
  comparison,
  compileWhole,
  declarations,
  folderWith,
  isAt,
  objectionsIn,
  removeFolder,
} from './proof/whole.js';
import type { Address, Compared, Objection } from './proof/whole.js';
import { readDocument } from './read/boundary.js';
import { readSchema } from './read/schema.js';
import { readText } from './read/source.js';
import type { Result } from './result.js';
import { writeTypesModule } from './write/types/module.js';
import { writeZodModule } from './write/zod/module.js';

const TEXT = readFileSync(
  new URL(
    '../../../tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json',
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

//#region what the raw document says there is

const Carrier = z.object({ schema: z.looseObject({}) });
const Content = z.record(z.string(), Carrier);
const Operation = z.object({
  operationId: z.string(),
  parameters: z.array(Carrier.extend({ in: z.string(), name: z.string() })).optional(),
  requestBody: z.object({ content: Content }).optional(),
  responses: z.record(
    z.string(),
    z.object({
      headers: z.record(z.string(), Carrier).optional(),
      content: Content.optional(),
    }),
  ),
});
/** A path that gives parameters of its own would be read wrongly here, so it is refused. */
const RAW = z
  .object({
    components: z.object({ schemas: z.record(z.string(), z.looseObject({})) }),
    paths: z.record(z.string(), z.record(z.enum(['get', 'post']), Operation.optional())),
  })
  .parse(JSON.parse(TEXT));

const OPERATIONS = Object.entries(RAW.paths).flatMap(([path, item]) =>
  Object.entries(item).flatMap(([method, one]) =>
    one === undefined ? [] : [{ ...one, place: [path, method] }],
  ),
);

const ADDRESSES: readonly Address[] = [
  ...Object.keys(RAW.components.schemas).map((name) => ['components', name]),
  ...OPERATIONS.flatMap(({ place, parameters = [], requestBody, responses }) => [
    ...parameters.map((one) => ['parameters', ...place, one.in, one.name]),
    ...Object.keys(requestBody?.content ?? {}).map((media) => ['bodies', ...place, media]),
    ...Object.entries(responses).flatMap(([status, { headers = {}, content = {} }]) => [
      ...Object.keys(content).map((media) => ['responses', ...place, status, media]),
      ...Object.keys(headers).map((name) => ['headers', ...place, status, name]),
    ]),
  ]),
];
const STATUSES = new Map(
  OPERATIONS.map(({ operationId, responses }) => [operationId, Object.keys(responses)]),
);
const JSON_TEXT = 'application/json';

//#endregion
//#region the modules, and each way of breaking one

const DOCUMENT = given(readText(TEXT, 'json'));
const ROOT = given(
  closeObjects(given(readDocument(DOCUMENT, (node) => readSchema(node, DOCUMENT)))),
).root;
const SCHEMAS = given(writeZodModule(ROOT));
const TYPES = given(writeTypesModule(ROOT));

/** Where the body of a 200 stands in the types module. */
function bodyOf(operation: string, ...keys: readonly string[]): readonly string[] {
  return ['operations', operation, 'responses', '200', 'content', JSON_TEXT, ...keys];
}

const SEARCH = 'getLessonsSearchByTextSimilarity';
const ASSETS = 'getAssetsGetLessonAssets';
const RATE = 'getRateLimitGetRateLimit';

const NULL_TO_UNDEFINED: Change = (node) =>
  isLiteralTypeNode(node) &&
  node.literal.kind === SyntaxKind.NullKeyword &&
  isAt(node, ...bodyOf(SEARCH, 'units', 'examBoardTitle'))
    ? factory.createKeywordTypeNode(SyntaxKind.UndefinedKeyword)
    : undefined;

const KEY_DROPPED: Change = (node) =>
  isTypeLiteralNode(node) && isAt(node, ...bodyOf(ASSETS))
    ? factory.createTypeLiteralNode(
        node.members.filter((member) => !isAt(member, ...bodyOf(ASSETS, 'assets'))),
      )
    : undefined;

const KEY_REQUIRED: Change = (node) =>
  isPropertySignature(node) && isAt(node, ...bodyOf(ASSETS, 'assets'))
    ? factory.updatePropertySignature(node, undefined, node.name, undefined, node.type)
    : undefined;

function anyAt(...keys: readonly string[]): Change {
  return (node) =>
    isPropertySignature(node) && isAt(node, ...keys)
      ? factory.updatePropertySignature(
          node,
          undefined,
          node.name,
          node.questionToken,
          factory.createKeywordTypeNode(SyntaxKind.AnyKeyword),
        )
      : undefined;
}

const ZOD_ANY: Change = (node) =>
  isPropertyAccessExpression(node) &&
  node.name.text === 'number' &&
  isAt(node, 'responses', '/rate-limit', 'get', '200', JSON_TEXT, 'limit')
    ? factory.createPropertyAccessExpression(node.expression, 'any')
    : undefined;

const STATUS_AS_TEXT: Change = (node: Node) =>
  isNumericLiteral(node) ? factory.createStringLiteral(node.text) : undefined;

const SEARCH_ADDRESS = `responses > /search/lessons > get > 200 > ${JSON_TEXT}`;
const ASSETS_ADDRESS = `responses > /lessons/{lesson}/assets > get > 200 > ${JSON_TEXT}`;
const RATE_ADDRESS = `responses > /rate-limit > get > 200 > ${JSON_TEXT}`;

type Found = Readonly<Record<keyof Compared, readonly string[]>>;
const NOTHING: Found = { mismatches: [], keys: [], anys: [], statuses: [] };

interface Break {
  readonly types: string;
  readonly schemas?: string;
  readonly found: Found;
}

const BREAKS = {
  'null to undefined': {
    types: broken(TYPES, NULL_TO_UNDEFINED),
    found: { ...NOTHING, mismatches: [SEARCH_ADDRESS] },
  },
  'an optional key dropped': {
    types: broken(TYPES, KEY_DROPPED),
    found: { ...NOTHING, mismatches: [ASSETS_ADDRESS], keys: [ASSETS_ADDRESS] },
  },
  'an optional key made required': {
    types: broken(TYPES, KEY_REQUIRED),
    found: { ...NOTHING, mismatches: [ASSETS_ADDRESS], keys: [ASSETS_ADDRESS] },
  },
  'one property typed any': {
    types: broken(TYPES, anyAt(...bodyOf(RATE, 'limit'))),
    found: { ...NOTHING, mismatches: [RATE_ADDRESS], anys: [`${RATE_ADDRESS} > limit`] },
  },
  'a whole body typed any': {
    types: broken(TYPES, anyAt(...bodyOf(RATE))),
    found: {
      ...NOTHING,
      mismatches: [RATE_ADDRESS],
      keys: [RATE_ADDRESS],
      anys: [RATE_ADDRESS],
    },
  },
  'one property any in both modules, which are then one type': {
    types: broken(TYPES, anyAt(...bodyOf(RATE, 'limit'))),
    schemas: broken(SCHEMAS, ZOD_ANY),
    found: { ...NOTHING, anys: [`${RATE_ADDRESS} > limit`] },
  },
  'every status written as text': {
    types: broken(TYPES, STATUS_AS_TEXT),
    found: { ...NOTHING, statuses: [...STATUSES.keys()] },
  },
} satisfies Readonly<Record<string, Break>>;

//#endregion
//#region programs that use the modules

const SAME = `
type Same<A, B> =
  (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
`;

function client(body: string): string {
  return `
import createClient from 'openapi-fetch';
import type { components, operations, paths } from './types.js';
${SAME}
type Schemas = components['schemas'];
export type Failed =
  | Schemas['error.BAD_REQUEST']
  | Schemas['error.UNAUTHORIZED']
  | Schemas['error.NOT_FOUND'];
export type Asset = operations['getAssetsGetLessonAsset']['responses'];
const client = createClient<paths>({ baseUrl: 'https://example.com' });
export async function use(): Promise<void> {
  ${body}
}
`;
}

/** A right use of the client for each thing it is asked about. */
const RIGHT = {
  'a path parameter': `
    const got = await client.GET('/subjects/{subject}/key-stages', {
      params: { path: { subject: 'maths' } },
    });
    const data: Same<
      NonNullable<typeof got.data>,
      { keyStageTitle: string; keyStageSlug: string }[]
    > = true;
    void data;`,
  'a query parameter': `
    const path = { sequence: 'english-primary' };
    await client.GET('/sequences/{sequence}/units', { params: { path, query: { year: 'all-years' } } });
    await client.GET('/sequences/{sequence}/units', { params: { path } });`,
  'the body of a POST': `
    const got = await client.POST('/lessons/check-restricted', { body: { lessonSlugs: ['a'] } });
    const data: Same<
      NonNullable<typeof got.data>,
      { [x: string]: 'ogl-compatible' | 'restricted' }
    > = true;
    void data;`,
  'the 302': `
    const got = await client.GET('/lessons/{lesson}/assets/{type}', {
      params: { path: { lesson: 'a', type: 'slideDeck' } },
    });
    const data: Same<typeof got.data, undefined> = true;
    const statuses: Same<keyof Asset, 302 | 400 | 401 | 404> = true;
    const location: Same<Asset[302]['headers'], { Location?: string }> = true;
    void [data, statuses, location];`,
  'an error status': `
    const got = await client.GET('/rate-limit');
    const error: Same<NonNullable<typeof got.error>, Failed> = true;
    const missing: Same<
      operations['getRateLimitGetRateLimit']['responses'][404]['content']['application/json'],
      Schemas['error.NOT_FOUND']
    > = true;
    const message: string | undefined = got.error?.message;
    void [error, missing, message];`,
} as const;

/** A wrong use of each, with the one place at which the compiler must object to it. */
const WRONG: Readonly<Record<keyof typeof RIGHT, readonly [string, string]>> = {
  'a path parameter': [
    `await client.GET('/subjects/{subject}/key-stages', { params: { path: { subject: 'alchemy' } } });`,
    'subject',
  ],
  'a query parameter': [
    `await client.GET('/sequences/{sequence}/units', {
      params: { path: { sequence: 'a' }, query: { year: 'twelve' } },
    });`,
    'year',
  ],
  'the body of a POST': [
    `await client.POST('/lessons/check-restricted', { body: { lessonSlugs: 'a' } });`,
    'lessonSlugs',
  ],
  'the 302': [`const body: Asset[302]['content'] = { 'application/json': {} }; void body;`, 'body'],
  'an error status': [
    `const { error } = await client.GET('/rate-limit'); void error?.reason;`,
    'reason',
  ],
};

/**
 * The shapes a consumer reads out of schemas, at the addresses the document now gives them.
 * The compiler reads this program, and it is run as well.
 */
const CONSUMER = `
import { components, operations, responses } from './schemas.js';
${SAME}
const JSON_TEXT = 'application/json';
const lesson = operations.getLessonsGetLesson.responses['200'][JSON_TEXT];
const unit = operations.getUnitsGetUnit.responses['200'][JSON_TEXT];

export const subjects = responses['/subjects'].get['200'][JSON_TEXT].element.options;
export const years = operations.getSequencesGetSequenceUnits.parameters.query.year.options;
export const units = lesson.shape.units;
export const keyStages = operations.getSubjectsGetSubject.responses['200'][JSON_TEXT].shape.keyStages;
export const children =
  unit.shape.programmeFactors.unwrap().shape.childSubject.unwrap().shape.slug.options;
export const issues = components['error.NOT_FOUND'].shape.issues.unwrap().element.shape.message;

type Child = 'biology' | 'chemistry' | 'combined-science' | 'physics';
export const isChild: Same<(typeof children)[number], Child> = true;
export const isSubject: 'maths' extends (typeof subjects)[number] ? true : false = true;
export const isNoOther: 'alchemy' extends (typeof subjects)[number] ? true : false = false;
export const isYear: 'all-years' extends (typeof years)[number] ? true : false = true;
export const isNoYear: 'twelve' extends (typeof years)[number] ? true : false = false;
`;

//#endregion

const WHOLE = 'whole';
const CASES = Object.keys(RIGHT);

function fileOf(folder: string, name: string): string {
  return join(folder, name);
}

let folder = '';

beforeAll(() => {
  const compare = comparison({ addresses: ADDRESSES, statuses: STATUSES });
  const files = Object.entries(BREAKS).flatMap(([, one]: [string, Break], index) => [
    [`break-${String(index)}/types.ts`, one.types],
    [`break-${String(index)}/schemas.ts`, one.schemas ?? `export * from '../${WHOLE}/schemas.js';`],
    [`break-${String(index)}/compare.ts`, compare],
    [`break-${String(index)}/client.ts`, client(RIGHT['a path parameter'])],
  ]);
  folder = folderWith({
    ...Object.fromEntries(files),
    [`${WHOLE}/types.ts`]: TYPES,
    [`${WHOLE}/schemas.ts`]: SCHEMAS,
    [`${WHOLE}/compare.ts`]: compare,
    [`${WHOLE}/consumer.ts`]: CONSUMER,
    ...Object.fromEntries(
      Object.entries(RIGHT).map(([what, body]) => [
        `${WHOLE}/right-${String(CASES.indexOf(what))}.ts`,
        client(body),
      ]),
    ),
    ...Object.fromEntries(
      Object.entries(WRONG).map(([what, [body]]) => [
        `${WHOLE}/wrong-${String(CASES.indexOf(what))}.ts`,
        client(body),
      ]),
    ),
  });
});

afterAll(() => {
  removeFolder(folder);
});

describe('what there is to compare', () => {
  it('is every schema the document states outside another, and the model holds together', () => {
    expect(faultsIn(ROOT)).toEqual([]);
    expect(ADDRESSES).toHaveLength(206);
    expect(STATUSES.size).toBe(32);
  });
});

describe.each(MODES)('Oak’s whole document, %s', (mode, exact) => {
  let program: Program;
  let objections: readonly Objection[] = [];
  let written: ReturnType<typeof declarations>;

  beforeAll(() => {
    const names = [
      'types',
      'schemas',
      'compare',
      'consumer',
      ...CASES.map((_, at) => `right-${String(at)}`),
    ];
    const start = performance.now();
    program = compileWhole(
      folder,
      names.map((name) => `${WHOLE}/${name}.ts`),
      exact,
    );
    objections = objectionsIn(program);
    written = declarations(program);
    const seconds = (performance.now() - start) / 1000;
    console.table({
      [mode]: {
        addresses: ADDRESSES.length,
        diagnostics: objections.length + written.objections.length,
        'compile seconds': seconds.toFixed(1),
        'schemas.d.ts bytes': written.sizes.get('schemas.d.ts'),
        'types.d.ts bytes': written.sizes.get('types.d.ts'),
      },
    });
  });

  it('compiles with its declarations, its right uses and what a consumer reads', () => {
    expect(objections).toEqual([]);
    expect(written.objections).toEqual([]);
    expect(written.sizes.get('schemas.d.ts')).toBeGreaterThan(0);
  });

  it('has the same type at every address, the same keys and no `any`', () => {
    expect(compared(program, fileOf(folder, `${WHOLE}/compare.ts`))).toEqual(NOTHING);
  });

  describe('a wrong use of the client', () => {
    let wrong: Program;
    beforeAll(() => {
      wrong = compileWhole(
        folder,
        CASES.map((_, at) => `${WHOLE}/wrong-${String(at)}.ts`),
        exact,
      );
    });

    it.each(Object.entries(WRONG))('is refused, for %s', (what, [, at]) => {
      const file = fileOf(folder, `${WHOLE}/wrong-${String(CASES.indexOf(what))}.ts`);

      expect(objectionsIn(wrong, file).map((one) => one.at)).toEqual([at]);
    });
  });

  describe('a broken module', () => {
    let breaks: Program;
    beforeAll(() => {
      const names = Object.keys(BREAKS).flatMap((_, at) => [
        `break-${String(at)}/compare.ts`,
        `break-${String(at)}/client.ts`,
      ]);
      breaks = compileWhole(folder, names, exact);
    });

    it.each(Object.entries(BREAKS))('is seen: %s', (what, { found }) => {
      const at = `break-${String(Object.keys(BREAKS).indexOf(what))}`;
      const { mismatches, ...others } = compared(breaks, fileOf(folder, `${at}/compare.ts`));

      expect({ ...others, mismatches: mismatches.map(({ address }) => address) }).toEqual(found);
    });

    it('gives a client no data where its statuses are text', () => {
      const at = Object.keys(BREAKS).indexOf('every status written as text');
      const file = fileOf(folder, `break-${String(at)}/client.ts`);

      expect(objectionsIn(breaks, file).map((one) => one.at)).toEqual(['data']);
    });
  });
});

describe('what a consumer reads out of the schemas', () => {
  const Enum = z.object({ enum: z.array(z.string()) });
  const Consumer = z.object({
    subjects: z.array(z.string()),
    years: z.array(z.string()),
    children: z.array(z.string()),
    units: z.instanceof(z.ZodArray),
    keyStages: z.instanceof(z.ZodArray),
    issues: z.instanceof(z.ZodString),
  });

  it('is what the document says', async () => {
    const loaded: unknown = await import(
      pathToFileURL(fileOf(folder, `${WHOLE}/consumer.ts`)).href
    );
    const read = Consumer.parse(loaded);
    const get = (path: string) => RAW.paths[path]?.get;
    const items = z.object({ items: Enum });
    const child = z.object({
      properties: z.object({
        programmeFactors: z.object({
          properties: z.object({
            childSubject: z.object({ properties: z.object({ slug: Enum }) }),
          }),
        }),
      }),
    });
    const schemaOf = (path: string) => get(path)?.responses['200']?.content?.[JSON_TEXT]?.schema;
    const year = get('/sequences/{sequence}/units')?.parameters?.find(
      ({ name }) => name === 'year',
    );

    expect(read.subjects).toEqual(items.parse(schemaOf('/subjects')).items.enum);
    expect(read.years).toEqual(Enum.parse(year?.schema).enum);
    expect(read.children).toEqual(
      child.parse(schemaOf('/units/{unit}/summary')).properties.programmeFactors.properties
        .childSubject.properties.slug.enum,
    );
  });
});
