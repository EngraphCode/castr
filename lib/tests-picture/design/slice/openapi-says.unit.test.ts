/**
 * The boundary held to what OpenAPI 3.1 and 3.2 say, each rule in the specification's own
 * words. Where the two versions word a rule alike, the words are those of 3.2.0.
 */

import { describe, expect, it } from 'vitest';

import { EVERY, NONE, STRING, array, at, fields, named, object, ref } from '../build.js';
import type { DefinitionId, Shape } from '../model.js';
import { isPart, partsOf } from '../root.js';
import type { Defined, Definitions, Kind, Root } from '../root.js';
import { saying } from '../shapes.js';

import { closeObjects } from './close.js';
import { readDocument } from './read/boundary.js';
import { readSchema } from './read/schema.js';
import { readText } from './read/source.js';
import type { Read } from './read/source.js';
import type { Result } from './result.js';
import { endpointsOf } from './write/endpoints/module.js';
import type { Endpoint } from './write/endpoints/endpoint.js';
import { alone, writeJsonSchemas } from './write/json-schema/document.js';
import { writeDocument } from './write/openapi/document.js';
import { schemasOf } from './write/openapi/schema.js';
import type { WriterRefusal, Written } from './write/refusal.js';
import { writeTypesModule } from './write/types/module.js';
import { writeZodModule } from './write/zod/module.js';

const TEXT = { type: 'string' };
const OK = { 200: { description: 'ok' } };

function given<T>(result: Result<T, unknown>): T {
  if (!result.ok) {
    throw new Error('refused', { cause: result.error });
  }
  return result.value;
}

function read(document: object): Read<Root> {
  const source = given(readText(JSON.stringify(document), 'json'));
  return readDocument(source, (node) => readSchema(node, source));
}

/** A document of one operation, `get` at `/a`. */
function documentOf(operation: object, more: object = {}): object {
  const get = { operationId: 'one', responses: OK, ...operation };
  return {
    openapi: '3.1.0',
    info: { title: 'An API', version: '1' },
    paths: { '/a': { get } },
    ...more,
  };
}

function withSchema(schema: object): object {
  return documentOf({}, { components: { schemas: { A: schema } } });
}

function rejections(document: object): readonly (readonly [string, readonly string[], unknown])[] {
  const result = read(document);
  return result.ok ? [] : result.error.map(({ kind, at, why }) => [kind, at.steps, why.because]);
}

function whys(written: Written<unknown>): readonly (readonly [WriterRefusal['kind'], string])[] {
  return written.ok ? [] : written.error.map(({ kind, why }) => [kind, why.because]);
}

/** Every output of a document, so that what is ignored can be looked for in each. */
function outputsOf(root: Root): Readonly<Record<string, Written<unknown>>> {
  return {
    types: writeTypesModule(root),
    zod: writeZodModule(root),
    'JSON Schema': writeJsonSchemas(root),
    endpoints: endpointsOf(root),
    OpenAPI: writeDocument(root, schemasOf(root)),
  };
}

function changed<K extends Kind>(
  root: Root,
  kind: K,
  change: (is: Defined<K>['is']) => Defined<K>['is'],
): Root {
  const all: readonly Defined<K>[] = partsOf<K>(root.definitions[kind]);
  const held = all.map((one) => ({ ...one, is: change(one.is) }));
  return { ...root, definitions: { ...root.definitions, [kind]: held } };
}

function adding(root: Root, more: Partial<Definitions>): Root {
  return { ...root, definitions: { ...root.definitions, ...more } };
}

const IN_GET = ['paths', '/a', 'get'];
const IN_HEADERS = [...IN_GET, 'responses', '200', 'headers'];

describe('what OpenAPI says is ignored', () => {
  const headers = { 'content-TYPE': { schema: TEXT }, Trace: { schema: TEXT } };
  const responses = { 200: { description: 'ok', headers } };
  const parameters = ['Accept', 'content-type', 'AUTHORIZATION'].map((name) => ({
    name,
    in: 'header',
    schema: TEXT,
  }));
  const plain = documentOf({
    responses: { 200: { description: 'ok', headers: { Trace: { schema: TEXT } } } },
  });

  it('Response Object, headers: “If a response header is defined with the name "Content-Type", it SHALL be ignored.”', () => {
    const root = given(read(documentOf({ responses })));

    expect(root.record.ignored).toMatchObject([
      { name: 'content-TYPE', place: { steps: [...IN_HEADERS, 'content-TYPE'] } },
    ]);
    expect(outputsOf(root)).toEqual(outputsOf(given(read(plain))));
    expect(Object.values(outputsOf(root)).flatMap(whys)).toEqual([]);
  });

  it('Parameter Object, name: “If `in` is "header" and the `name` field is "Accept", "Content-Type" or "Authorization", the parameter definition SHALL be ignored.”', () => {
    const root = given(read(documentOf({ parameters })));

    expect(root.record.ignored).toMatchObject(
      parameters.map(({ name }, index) => ({
        name,
        place: { steps: [...IN_GET, 'parameters', String(index)] },
      })),
    );
    expect(outputsOf(root)).toEqual(outputsOf(given(read(documentOf({})))));
  });

  it('and so nothing in it is read, nor refused', () => {
    const odd = { style: 'none of them', schema: { type: 'nothing' } };

    expect(
      rejections(documentOf({ parameters: [{ name: 'Accept', in: 'header', ...odd }] })),
    ).toEqual([]);
    expect(
      rejections(
        documentOf({ responses: { 200: { description: '', headers: { 'Content-Type': odd } } } }),
      ),
    ).toEqual([]);
  });

  it('and one that is ignored hides no parameter that is missing', () => {
    const get = { operationId: 'one', responses: OK, parameters };

    expect(rejections(documentOf({}, { paths: { '/{id}': { get } } }))).toEqual([
      ['NOT-READ', ['paths', '/{id}', 'get'], 'a variable of the path has no parameter'],
    ]);
  });

  it.each([
    ['another parameter of a header', { name: 'X-Trace', in: 'header', schema: TEXT }],
    ['a cookie called Accept', { name: 'Accept', in: 'cookie', schema: TEXT }],
  ])('and not %s', (_what, parameter) => {
    expect(rejections(documentOf({ parameters: [parameter] }))).toEqual([
      ['NOT-YET-BUILT', [...IN_GET, 'parameters', '0', 'in'], parameter.in],
    ]);
  });

  it('a query’s parameter called Accept is read, and nothing is said to be ignored', () => {
    const parameter = { name: 'Accept', in: 'query', schema: TEXT };
    const root = given(read(documentOf({ parameters: [parameter] })));

    expect(root.record.ignored).toEqual([]);
    expect(given(endpointsOf(root))).toMatchObject([{ parameters: [{ name: 'Accept' }] }]);
  });

  it('a model that holds one all the same gives no output that says it, and OpenAPI refuses it', () => {
    const root = changed(given(read(plain)), 'response', (is) => ({
      ...is,
      headers: new Map([...is.headers].map(([, use]) => ['CONTENT-type', use])),
    }));
    const { OpenAPI, 'JSON Schema': schemas, endpoints } = outputsOf(root);

    expect(endpoints).toMatchObject({ value: [{ responses: [{ headers: [] }] }] });
    expect(schemas).toMatchObject({ ok: true });
    expect(
      alone(given(writeJsonSchemas(root)), 'operations', 'one', 'headers', '200', 'CONTENT-type')
        .ok,
    ).toBe(false);
    expect(whys(OpenAPI ?? endpointsOf(root))).toContainEqual([
      'UNEXPRESSIBLE',
      'a header of this name is ignored',
    ]);
  });
});

/** A parameter or a header as a model holds it, defined under a name. */
function definitionOf<K extends 'parameter' | 'header'>(
  id: string,
  is: Defined<K>['is'],
): Defined<K> {
  return { id: at(named(id)), aliases: [], is };
}

const CARRIER = {
  required: false,
  deprecated: false,
  carried: {
    by: 'shape',
    shape: STRING,
    styled: { style: 'simple', explode: false, reserved: false },
  },
  examples: new Map<string, never>(),
  extensions: new Map<string, never>(),
} as const;

describe('RFC 9110, section 5.1, “states header names are case-insensitive” (Parameter Locations; Response Object, headers)', () => {
  const twice = { Trace: { schema: TEXT }, tRACE: { schema: TEXT } };

  it('so one response does not define one header twice', () => {
    const responses = { 200: { description: 'ok', headers: twice } };

    expect(rejections(documentOf({ responses }))).toEqual([
      [
        'NOT-READ',
        [...IN_HEADERS, 'tRACE'],
        'a header is another with its letters in another case',
      ],
    ]);
  });

  it('nor does any output of a model that does', () => {
    const one = documentOf({
      responses: { 200: { description: 'ok', headers: { Trace: { schema: TEXT } } } },
    });
    const root = changed(given(read(one)), 'response', (is) => ({
      ...is,
      headers: new Map(
        [...is.headers].flatMap(([name, use]) => [
          [name, use],
          ['tRACE', use],
        ]),
      ),
    }));

    expect(whys(endpointsOf(root))).toEqual([['NOT-YET-BUILT', 'two of one name']]);
    expect(whys(writeTypesModule(root))).toEqual([['NOT-YET-BUILT', 'two of one name']]);
    expect(whys(writeJsonSchemas(root))).toEqual([['NOT-YET-BUILT', 'two schemas of one name']]);
    expect(whys(writeDocument(root, schemasOf(root)))).toContainEqual([
      'UNEXPRESSIBLE',
      'two headers of one name',
    ]);
  });

  it('and an operation’s header replaces its path’s: “These parameters can be overridden at the operation level”', () => {
    const own = definitionOf<'parameter'>('own', {
      ...CARRIER,
      name: 'X-TRACE',
      location: 'header',
      mayBeEmpty: false,
    });
    const shared = definitionOf<'parameter'>('shared', {
      ...CARRIER,
      name: 'x-trace',
      location: 'header',
      mayBeEmpty: false,
    });
    const using = ({ id }: Defined<'parameter'>) => ({
      edge: { kind: 'parameter', target: { state: 'resolved', to: id } } as const,
    });
    const base = adding(given(read(documentOf({}))), { parameter: [own, shared] });
    const root = changed(
      changed(base, 'operation', (is) => ({ ...is, parameters: [using(own)] })),
      'path-item',
      (is) => ({ ...is, parameters: [using(shared)] }),
    );
    const schemas = given(writeJsonSchemas(root));

    expect(given(endpointsOf(root))).toMatchObject([{ parameters: [{ name: 'X-TRACE' }] }]);
    expect(given(endpointsOf(root))[0]?.parameters).toHaveLength(1);
    expect(alone(schemas, 'operations', 'one', 'parameters', 'header', 'X-TRACE').ok).toBe(true);
    expect(alone(schemas, 'operations', 'one', 'parameters', 'header', 'x-trace').ok).toBe(false);

    const twice = changed(base, 'operation', (is) => ({
      ...is,
      parameters: [using(own), using(shared)],
    }));
    expect(whys(endpointsOf(twice))).toEqual([['NOT-YET-BUILT', 'two of one name']]);
    expect(whys(writeTypesModule(twice))).toEqual([['NOT-YET-BUILT', 'two of one name']]);
  });
});

describe('where an API is served is in the definition of each endpoint', () => {
  const REGION = { default: 'eu', enum: ['eu', 'us'], description: 'Where' };
  const servers = [
    { url: 'https://a.example', description: 'Live' },
    { url: 'https://{region}.example', variables: { region: REGION } },
  ];
  const root = given(read(documentOf({}, { servers })));
  const serversOf = (from: Root): Endpoint['servers'] | undefined =>
    given(endpointsOf(from))[0]?.servers;
  const other = (address: string): NonNullable<Defined<'operation'>['is']['servers']> => [
    {
      address: [{ part: 'text', text: address }],
      variables: new Map(),
      extensions: new Map(),
    },
  ];

  it('with each variable, its default, the values it may have and what is said of each', () => {
    expect(serversOf(root)).toEqual([
      {
        address: 'https://a.example',
        parts: [{ part: 'text', text: 'https://a.example' }],
        description: 'Live',
        variables: [],
      },
      {
        address: 'https://{region}.example',
        parts: [
          { part: 'text', text: 'https://' },
          { part: 'variable', name: 'region' },
          { part: 'text', text: '.example' },
        ],
        variables: [{ name: 'region', default: 'eu', allowed: ['eu', 'us'], description: 'Where' }],
      },
    ]);
  });

  it('OpenAPI Object, servers: “If the `servers` field is not provided, or is an empty array, the default value would be an array consisting of a single Server Object with a url value of /.”', () => {
    expect(serversOf(given(read(documentOf({}))))).toMatchObject([{ address: '/' }]);
    expect(serversOf(given(read(documentOf({}, { servers: [] }))))).toMatchObject([
      { address: '/' },
    ]);
  });

  it('Path Item Object, servers: “If a `servers` array is specified at the OpenAPI Object level, it will be overridden by this value.”', () => {
    const at = changed(root, 'path-item', (is) => ({ ...is, servers: other('/path') }));

    expect(serversOf(at)).toMatchObject([{ address: '/path' }]);
  });

  it('Operation Object, servers: “If a `servers` array is specified at the Path Item Object or OpenAPI Object level, it will be overridden by this value.”', () => {
    const at = changed(root, 'path-item', (is) => ({ ...is, servers: other('/path') }));
    const in_ = changed(at, 'operation', (is) => ({ ...is, servers: other('/operation') }));

    expect(serversOf(in_)).toMatchObject([{ address: '/operation' }]);
  });
});

describe('JSON Schema Validation, section 6.5.3, `required`', () => {
  const schema = (...required: readonly string[]): object =>
    withSchema({ type: 'object', properties: { a: TEXT, b: TEXT }, required });

  it('“Elements of this array, if any, MUST be strings, and MUST be unique.”', () => {
    expect(rejections(schema('a', 'b', 'a'))).toEqual([
      [
        'NOT-READ',
        ['components', 'schemas', 'A', 'required', '2'],
        'a key is required that is required before it',
      ],
    ]);
    expect(rejections(schema('a', 'b'))).toEqual([]);
  });
});

describe('Operation Object, operationId: “Unique string used to identify the operation.”', () => {
  const pathsOf = (...operations: readonly object[]): object =>
    documentOf(
      {},
      {
        paths: Object.fromEntries(
          operations.map((one, index) => [`/${index}`, { get: { responses: OK, ...one } }]),
        ),
      },
    );
  const EMPTY = { operationId: '' };

  it.each([
    ['one with none before it', [{}, {}, EMPTY]],
    ['one with none after it', [EMPTY, {}, {}]],
  ])('an empty one is the name of one operation, and is not that of %s', (_what, operations) => {
    const root = given(read(pathsOf(...operations)));
    const names = given(endpointsOf(root)).map((one) => ('name' in one ? one.name : 'none'));

    expect(names).toEqual(operations.map((one) => ('operationId' in one ? '' : 'none')));
  });

  it('“The id MUST be unique among all operations described in the API”, the empty one too', () => {
    expect(rejections(pathsOf(EMPTY, EMPTY))).toEqual([
      ['NOT-READ', ['paths', '/1', 'get'], 'an operation has the name of another'],
    ]);
  });

  it('and is a second name its schemas are found under, after their path and method', () => {
    const places = [EMPTY, {}].map((operation) => {
      const { root } = given(writeJsonSchemas(given(read(pathsOf(operation)))));
      const under = (key: string) => (root.is === 'registry' ? root.members.get(key) : undefined);
      const [responses, operations] = [under('responses'), under('operations')];
      return [responses, operations].map((one) =>
        one?.is === 'registry' ? [...one.members.keys()] : [],
      );
    });

    expect(places).toEqual([
      [['/0'], ['']],
      [['/0'], []],
    ]);
  });
});

describe('JSON Schema Validation, section 9.5, `examples`', () => {
  const shapeOf = (schema: object): Shape | undefined =>
    given(read(withSchema(schema))).definitions.shape[0]?.is;

  it('“The value of this keyword MUST be an array. There are no restrictions placed on the values within the array.”', () => {
    expect(shapeOf({ ...TEXT, examples: ['a', ['b'], 1, null] })).toMatchObject({
      said: { examples: [{ value: 'a' }, { kind: 'array' }, { kind: 'number' }, { kind: 'null' }] },
    });
    expect(rejections(withSchema({ ...TEXT, examples: 'a' }))).toEqual([
      ['NOT-READ', ['components', 'schemas', 'A', 'examples'], { says: 'wanted', kind: 'array' }],
    ]);
  });

  it('Schema Object: “The `example` field has been deprecated in favor of the JSON Schema `examples` keyword”, so one of either is one value', () => {
    expect(shapeOf({ ...TEXT, example: ['a'] })).toEqual(shapeOf({ ...TEXT, examples: [['a']] }));
  });

  it('both at once are refused, for which comes first is not said', () => {
    expect(rejections(withSchema({ ...TEXT, example: 'a', examples: ['b'] }))).toEqual([
      ['NOT-YET-BUILT', ['components', 'schemas', 'A', 'example'], 'which is first is not said'],
    ]);
  });

  it('what is written is read again, and is the same', () => {
    const root = given(read(withSchema({ ...TEXT, example: 'a' })));
    const again = read(JSON.parse(JSON.stringify(given(writeDocument(root, schemasOf(root))))));

    expect(given(again)).toEqual(root);
  });
});

describe('an operation’s responses', () => {
  it('that are not stated are none in its endpoint, which always has the list', () => {
    const root = given(read(documentOf({ responses: undefined })));

    expect(given(endpointsOf(root))).toMatchObject([{ responses: [] }]);
  });

  it('of which there are none are not read', () => {
    expect(rejections(documentOf({ responses: {} }))).toEqual([
      ['NOT-READ', [...IN_GET, 'responses'], 'the responses hold no response'],
    ]);
  });
});

describe('an optional key that every object inherits', () => {
  const INHERITED = [
    'constructor',
    'hasOwnProperty',
    'isPrototypeOf',
    'propertyIsEnumerable',
    'toLocaleString',
    'toString',
    'valueOf',
  ];
  const objectWith = (name: string, required: readonly string[]): Root => {
    const schema = { type: 'object', properties: { [name]: TEXT }, required };
    return given(closeObjects(given(read(withSchema(schema))))).root;
  };

  it.each(INHERITED)('`%s` has no type, for `{}` is not of it: refused as it is in Zod', (name) => {
    const refused = [['UNEXPRESSIBLE', expect.any(String)]];

    expect(whys(writeTypesModule(objectWith(name, [])))).toEqual(refused);
    expect(whys(writeZodModule(objectWith(name, [])))).toEqual(refused);
  });

  // Zod reads what is inherited, which is a function, where the object has no such key.
  it.each(INHERITED)(
    'a required `%s` is refused in Zod where its shape takes a function',
    (name) => {
      const requiring = (shape: Shape): Root => {
        const root = objectWith(name, [name]);
        const [first] = root.definitions.shape;
        if (first === undefined || !isPart(first)) {
          throw new Error('the document has no schema');
        }
        const held = (id: DefinitionId, is: Shape): Defined<'shape'> => ({ id, aliases: [], is });
        const any = at(named('any'));
        return {
          ...root,
          definitions: {
            ...root.definitions,
            shape: [
              held(any, saying({ title: 'Any' }, EVERY)),
              held(first.id, object({ fields: fields({ [name]: shape }, [name]), rest: NONE })),
            ],
          },
        };
      };
      const misread = ['UNEXPRESSIBLE', 'Zod misreads a key that every object inherits'];
      const any = ref(at(named('any')));

      expect(writeZodModule(objectWith(name, [name])).ok).toBe(true);
      expect(whys(writeZodModule(requiring(EVERY)))).toContainEqual(misread);
      expect(whys(writeZodModule(requiring(any)))).toContainEqual(misread);
      expect(whys(writeZodModule(requiring({ kind: 'some', of: [STRING, any] })))).toContainEqual(
        misread,
      );
      expect(whys(writeZodModule(requiring(array({ after: STRING }))))).not.toContainEqual(misread);
    },
  );

  it.each(INHERITED)('a required `%s` is written', (name) => {
    expect(writeTypesModule(objectWith(name, [name])).ok).toBe(true);
  });
});
