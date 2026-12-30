/**
 * What the record holds: where each thing of a model came from, and each closure Castr
 * supplied. Judged on Oak's whole document, whose raw text says what there is to find, and on
 * small ones for what an edit does to it.
 */

import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

import { describe, expect, it } from 'vitest';

import type { JsonValue } from '../../refusals/judge.js';
import type { DefinitionId, Shape, Step } from '../model.js';
import { partsOf } from '../root.js';
import type { Defined, Root } from '../root.js';
import type { Steps } from '../types/place.js';

import { closeObjects } from './close.js';
import { addProperty } from './edit/add-property.js';
import type { Property } from './edit/add-property.js';
import { everyDefinition } from './edit/edited.js';
import { selectOperations } from './edit/select.js';
import { readDocument } from './read/boundary.js';
import { readSchema } from './read/schema.js';
import { readText } from './read/source.js';
import type { Result } from './result.js';
import { writeJsonSchemas } from './write/json-schema/document.js';
import { writeDocument } from './write/openapi/document.js';
import { schemasOf } from './write/openapi/schema.js';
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

function read(text: string): Root {
  const source = given(readText(text, 'json'));
  return given(readDocument(source, (node) => readSchema(node, source)));
}

function closing(root: Root): Root {
  return given(closeObjects(root)).root;
}

//#region the raw document

/** A part of a raw document, by the names that lead to it. */
function rawAt(raw: unknown, steps: Steps): unknown {
  return steps.reduce<unknown>(
    (held, step) =>
      typeof held === 'object' && held !== null ? Reflect.get(held, step) : undefined,
    raw,
  );
}

/** Where each object that states no policy stands in a raw document. Examples are not gone into. */
function unstatedIn(raw: unknown, steps: Steps = []): readonly Steps[] {
  if (typeof raw !== 'object' || raw === null) {
    return [];
  }
  const own = 'type' in raw && raw.type === 'object' && !('additionalProperties' in raw);
  return [
    ...(own ? [steps] : []),
    ...Object.entries(raw).flatMap(([key, member]) =>
      key === 'example' ? [] : unstatedIn(member, [...steps, key]),
    ),
  ];
}

function inOrder(all: readonly Steps[]): readonly string[] {
  return all.map((steps) => JSON.stringify(steps)).sort();
}

//#endregion
//#region the model

interface ShapeAt {
  readonly in: DefinitionId;
  readonly steps: readonly Step[];
  readonly shape: Shape;
}

/** A shape and each one inside it that this reader makes, with the steps to it. */
function shapesIn(at: ShapeAt): readonly ShapeAt[] {
  const { shape, steps } = at;
  const into = (inner: Shape, step: Step): readonly ShapeAt[] =>
    shapesIn({ ...at, shape: inner, steps: [...steps, step] });
  switch (shape.kind) {
    case 'said':
      return shapesIn({ ...at, shape: shape.of });
    case 'all':
    case 'some':
    case 'one':
      return [at, ...shape.of.flatMap((one, index) => into(one, { step: 'branch', index }))];
    case 'by-kind': {
      const { object, array } = shape.kinds;
      const part = object === 'any' ? undefined : object;
      const rest = part?.rest;
      return [
        at,
        ...[...(part?.fields ?? [])].flatMap(([name, one]) =>
          into(one.shape, { step: 'field', name }),
        ),
        ...(part?.names ? into(part.names, { step: 'names' }) : []),
        ...(typeof rest === 'object' ? into(rest, { step: 'rest' }) : []),
        ...(typeof array === 'object' && array.after !== 'unstated'
          ? into(array.after, { step: 'after' })
          : []),
      ];
    }
    default:
      return [at];
  }
}

/** Every shape a document holds, wherever it holds it. */
function shapesOf({ definitions }: Root): readonly ShapeAt[] {
  const held = (id: DefinitionId, shape: Shape | undefined): readonly ShapeAt[] =>
    shape === undefined ? [] : shapesIn({ in: id, steps: [], shape });
  return [
    ...definitions.shape.flatMap(({ id, is }) => held(id, is)),
    ...definitions.media.flatMap(({ id, is }) => held(id, is.whole)),
    ...[...partsOf(definitions.parameter), ...partsOf(definitions.header)].flatMap(({ id, is }) =>
      held(id, is.carried.by === 'shape' ? is.carried.shape : undefined),
    ),
  ];
}

/** The address of a thing, as one text a map can hold. */
function keyOf(at: { readonly in: DefinitionId; readonly steps: readonly Step[] }): string {
  return JSON.stringify([at.in, at.steps], (_key, value: unknown) =>
    value instanceof Map ? [...value] : value,
  );
}

function shapePlaces(root: Root): ReadonlyMap<string, Steps> {
  return new Map(
    root.record.places.flatMap((one) =>
      one.thing === 'shape' ? [[keyOf(one), one.place.steps] as const] : [],
    ),
  );
}

function isUnstated({ shape }: ShapeAt): boolean {
  return (
    shape.kind === 'by-kind' &&
    typeof shape.kinds.object === 'object' &&
    shape.kinds.object.rest === 'unstated'
  );
}

//#endregion

const RAW: unknown = JSON.parse(TEXT);
const READ = read(TEXT);
const CLOSED = closing(READ);
const CLOSED_BODY = [
  'paths',
  '/lessons/check-restricted',
  'post',
  'requestBody',
  'content',
  'application/json',
  'schema',
];

describe('where each thing of Oak’s document came from', () => {
  it('is held for every shape, and for nothing that is not there', () => {
    const shapes = shapesOf(READ).map(keyOf);
    const held = READ.record.places.filter(({ thing }) => thing === 'shape');

    expect(shapes.length).toBeGreaterThan(1000);
    expect(held).toHaveLength(shapes.length);
    expect([...shapePlaces(READ).keys()].sort()).toEqual([...shapes].sort());
  });

  it('is held for every part, and for the document', () => {
    const parts = everyDefinition(READ).filter(({ kind }) => kind !== 'shape');
    const held = READ.record.places.filter(({ thing }) => thing === 'part');

    expect(held).toHaveLength(parts.length + 1);
    expect(
      parts.filter(({ one }) => !held.some((place) => isDeepStrictEqual(place.in, one.id))),
    ).toEqual([]);
    expect(held.find((one) => one.in.place.length === 0)?.place).toEqual({
      steps: [],
      where: { line: 1, column: 1 },
    });
  });

  it('is a place the raw document has, with what the model says of it', () => {
    const places = shapePlaces(READ);
    const wrong = shapesOf(READ).filter((one) => {
      const raw = rawAt(RAW, places.get(keyOf(one)) ?? ['nowhere']);
      const { shape } = one;
      const says = (name: string): unknown => rawAt(raw, [name]);
      switch (shape.kind) {
        case 'by-kind': {
          const { object, array } = shape.kinds;
          const listed = array === undefined ? undefined : 'array';
          const type = object === undefined ? listed : 'object';
          const named = typeof object === 'object' ? [...(object.fields?.keys() ?? [])] : [];
          return type === undefined
            ? says('type') === undefined
            : says('type') !== type ||
                !isDeepStrictEqual(Object.keys(Object(says('properties'))), named);
        }
        case 'reference':
          return typeof says('$ref') !== 'string';
        case 'none':
          return raw !== false;
        default:
          return raw === undefined;
      }
    });

    expect(wrong).toEqual([]);
  });
});

describe('the closures Castr supplied', () => {
  it('are recorded, and each has its place in the source', () => {
    const places = shapePlaces(CLOSED);

    expect(READ.record.closed).toEqual([]);
    expect(CLOSED.record.closed.map((one) => places.get(keyOf(one)))).toEqual([CLOSED_BODY]);
  });

  it('with the objects the closed model leaves as they stand, are the 17 that state no policy', () => {
    const places = shapePlaces(CLOSED);
    const standing = shapesOf(CLOSED).filter(isUnstated);
    const listed = [...CLOSED.record.closed, ...standing].map(
      (one) => places.get(keyOf(one)) ?? ['nowhere'],
    );

    expect([CLOSED.record.closed.length, standing.length]).toEqual([1, 16]);
    expect(inOrder(listed)).toEqual(inOrder(unstatedIn(RAW)));
  });

  it('stay in the record of a document closed again, once each', () => {
    expect(closing(CLOSED).record).toEqual(CLOSED.record);
  });

  it('leave with the operation they were in, and stay with it', () => {
    const operations = [{ by: 'name', name: 'getLessonsPostCheckRestrictedLessons' }] as const;
    const [kept, dropped] = (['keep', 'drop'] as const).map((which) =>
      given(selectOperations(CLOSED, { which, operations, unused: 'drop' })),
    );

    expect(kept?.record.closed).toEqual(CLOSED.record.closed);
    expect(dropped?.record.closed).toEqual([]);
    for (const root of [kept, dropped]) {
      const shapes = root && shapesOf(root).filter(({ steps }) => steps.at(-1)?.step !== 'rest');
      const held = root && shapePlaces(root);
      expect(shapes?.filter((one) => held?.has(keyOf(one)) !== true)).toEqual([]);
      expect(
        root?.record.places.filter(
          (one) =>
            one.in.place.length > 0 &&
            !everyDefinition(root).some((all) => isDeepStrictEqual(all.one.id, one.in)),
        ),
      ).toEqual([]);
    }
  });
});

//#region small documents

const OPEN = { type: 'object', properties: { deep: { type: 'string' } } };
const SHUT = { ...OPEN, additionalProperties: false };

function documentOf(schemas: Readonly<Record<string, JsonValue>>, schema: JsonValue): string {
  return JSON.stringify({
    openapi: '3.1.0',
    info: { title: 'An API', version: '1' },
    paths: {
      '/a': {
        get: {
          operationId: 'a',
          responses: {
            '200': { description: 'Done', content: { 'application/json': { schema } } },
          },
        },
      },
    },
    components: { schemas },
  });
}

const PROPERTY: Omit<Property, 'referenced'> = {
  name: 'more',
  field: { presence: 'optional', shape: { kind: 'every' } },
};

function adding(root: Root, referenced: Property['referenced']): Root {
  const operation = { by: 'name', name: 'a' } as const;
  return given(
    addProperty(
      root,
      { operation, on: { status: 'code', code: 200 }, mediaType: 'application/json' },
      { ...PROPERTY, referenced },
    ),
  );
}

function mediaOf(root: Root): Defined<'media'> {
  const [media] = root.definitions.media;
  if (media === undefined) {
    throw new Error('the document holds no content');
  }
  return media;
}

const refTo = (name: string): JsonValue => ({ $ref: `#/components/schemas/${name}` });

/** A response that refers to a list, which refers to an object, which holds another. */
const NESTED = documentOf(
  {
    List: { type: 'array', items: refTo('One') },
    One: { type: 'object', properties: { in: OPEN } },
  },
  refTo('List'),
);

//#endregion

describe('a copy an edit makes of a named schema', () => {
  const root = closing(read(NESTED));

  it('has the closures of what it was copied from, at their places in the copy', () => {
    const copied = adding(root, 'copy');
    const media = mediaOf(copied);
    const own = copied.record.closed.filter((one) => isDeepStrictEqual(one.in, media.id));

    expect(media.is.whole?.kind).toBe('by-kind');
    expect(copied.record.closed).toHaveLength(root.record.closed.length + 2);
    expect(own.map(({ steps }) => steps)).toEqual([
      [{ step: 'after' }],
      [{ step: 'after' }, { step: 'field', name: 'in' }],
    ]);
  });

  it('came from where that did, and no place is said twice', () => {
    const copied = adding(root, 'copy');
    const { id } = mediaOf(copied);
    const places = shapePlaces(copied);
    const at = (...steps: readonly Step[]): Steps | undefined =>
      places.get(keyOf({ in: id, steps }));
    const one = ['components', 'schemas', 'One'];

    expect(at()).toEqual(['components', 'schemas', 'List']);
    expect(at({ step: 'after' })).toEqual(one);
    expect(at({ step: 'after' }, { step: 'field', name: 'in' })).toEqual([
      ...one,
      'properties',
      'in',
    ]);
    expect(places.size).toBe(copied.record.places.filter(({ thing }) => thing === 'shape').length);
  });

  it('and where every use is changed instead, the record stays as it was', () => {
    expect(adding(root, 'every use').record).toEqual(root.record);
  });
});

describe('an object that is all of several', () => {
  const choice = { type: 'object', oneOf: [SHUT, { ...SHUT, properties: { b: SHUT } }] };
  const root = closing(read(documentOf({ A: choice }, refTo('A'))));
  const [defined] = root.definitions.shape;

  it('has a place for each: its own, and that of the list it chooses from', () => {
    const places = defined && shapePlaces(root);
    const at = (...steps: readonly Step[]): Steps | undefined =>
      defined && places?.get(keyOf({ in: defined.id, steps }));
    const a = ['components', 'schemas', 'A'];

    expect(defined?.is.kind).toBe('all');
    expect([
      at(),
      at({ step: 'branch', index: 0 }),
      at({ step: 'branch', index: 1 }),
      at({ step: 'branch', index: 1 }, { step: 'branch', index: 1 }),
    ]).toEqual([a, a, [...a, 'oneOf'], [...a, 'oneOf', '1']]);
  });
});

describe('two models that differ only in their records', () => {
  const supplied = closing(read(documentOf({ A: OPEN }, refTo('A'))));
  const stated = closing(read(documentOf({ A: SHUT }, refTo('A'))));
  const outputsOf = (root: Root): readonly unknown[] => [
    writeZodModule(root),
    writeTypesModule(root),
    writeJsonSchemas(root),
    writeDocument(root, schemasOf(root)),
  ];

  it('are told apart by the record, which says who closed the object', () => {
    expect([supplied.record.closed.length, stated.record.closed.length]).toEqual([1, 0]);
  });

  it('are one in all else, so a comparison leaves the record out, and every output is the same', () => {
    expect({ ...supplied, record: undefined }).toEqual({ ...stated, record: undefined });
    expect(outputsOf(supplied)).toEqual(outputsOf(stated));
  });
});
