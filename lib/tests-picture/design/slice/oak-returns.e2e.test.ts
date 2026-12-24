/**
 * Oak's document, read into the model and written from it, is the document it was.
 *
 * The comparison is this file's own, over the two JSON values: the one `JSON.parse` gives
 * of Oak's text and the one written. It ignores the order of keys and nothing else, and
 * each difference it lets through is in one list with its reason. What differs and is not
 * in the list is something the model does not hold.
 *
 * Nothing here is closed: an object whose source states no policy for unknown keys comes
 * back with none.
 */

import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

import { describe, expect, it } from 'vitest';

import type { JsonValue } from '../../refusals/judge.js';
import { isJsonObject } from '../../rows/json.js';
import type { Shape } from '../model.js';
import { definitionAt, faultsIn, partsOf } from '../root.js';
import type { Defined, Kind, Root } from '../root.js';
import { ofValues, saying } from '../shapes.js';

import { closeObjects } from './close.js';
import { readDocument } from './read/boundary.js';
import { readSchema } from './read/schema.js';
import { readText } from './read/source.js';
import type { Steps } from '../types/place.js';
import type { Result } from './result.js';
import type { SourceNode } from './read/source.js';
import { writeJsonSchemas } from './write/json-schema/document.js';
import { writeDocument } from './write/openapi/document.js';
import { schemasOf } from './write/openapi/schema.js';
import type { WriteShape } from './write/openapi/writing.js';

const TEXT = readFileSync(
  new URL(
    '../../../tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json',
    import.meta.url,
  ),
  'utf8',
);
const RAW: JsonValue = JSON.parse(TEXT);

function given<T, E>(result: Result<T, E>): T {
  if (!result.ok) {
    throw new Error(JSON.stringify(result.error));
  }
  return result.value;
}

const DOCUMENT: SourceNode = given(readText(TEXT, 'json'));

function membersOf(value: JsonValue | undefined): ReadonlyMap<string, JsonValue> | undefined {
  if (Array.isArray(value)) {
    return new Map(value.map((item, index) => [String(index), item]));
  }
  return typeof value === 'object' && value !== null ? new Map(Object.entries(value)) : undefined;
}

function rawAt(steps: Steps): JsonValue {
  let value: JsonValue = RAW;
  for (const step of steps) {
    const next = membersOf(value)?.get(step);
    if (next === undefined) {
      throw new Error('the document has nothing there');
    }
    value = next;
  }
  return value;
}

//#region the comparison

type Members = ReadonlyMap<string, JsonValue> | undefined;

interface Difference {
  /** The keys and indexes that lead to it, in either document. */
  readonly at: Steps;
  readonly stated: JsonValue | undefined;
  readonly returned: JsonValue | undefined;
  /** What holds it, in each document. */
  readonly within: readonly [Members, Members];
}

function differences(
  stated: JsonValue | undefined,
  returned: JsonValue | undefined,
  at: Steps = [],
  within: Difference['within'] = [undefined, undefined],
): readonly Difference[] {
  const left = membersOf(stated);
  const right = membersOf(returned);
  if (
    left === undefined ||
    right === undefined ||
    Array.isArray(stated) !== Array.isArray(returned)
  ) {
    return stated === returned ? [] : [{ at, stated, returned, within }];
  }
  return [...new Set([...left.keys(), ...right.keys()])].flatMap((key) =>
    differences(left.get(key), right.get(key), [...at, key], [left, right]),
  );
}

interface Permitted {
  readonly what: string;
  readonly why: string;
  readonly is: (one: Difference) => boolean;
}

const PERMITTED: readonly Permitted[] = [
  {
    what: 'an empty `parameters` is written as none',
    why: 'the model holds one list, and an empty one says what no list says',
    is: ({ at, stated, returned }) =>
      at.length === 4 &&
      at[3] === 'parameters' &&
      Array.isArray(stated) &&
      stated.length === 0 &&
      returned === undefined,
  },
  {
    what: '`example` is written as `examples`, a list of it',
    why: 'the model holds one list, and no record says which keyword its source used',
    is: ({ at, within: [source, output] }) =>
      (at.at(-1) === 'example' || at.at(-1) === 'examples') &&
      output?.has('example') === false &&
      source?.has('examples') === false &&
      isDeepStrictEqual([source.get('example')], output.get('examples')),
  },
  {
    what: '`enum` of one value is written as `const`',
    why: 'the model holds a list of values, and no record says which keyword its source used',
    is: ({ at, within: [source, output] }) =>
      (at.at(-1) === 'enum' || at.at(-1) === 'const') &&
      output?.has('enum') === false &&
      source?.has('const') === false &&
      isDeepStrictEqual(source.get('enum'), [output.get('const')]),
  },
];

function notPermitted(found: readonly Difference[]): readonly Difference[] {
  return found.filter((one) => !PERMITTED.some(({ is }) => is(one)));
}

//#endregion

const ROOT = given(readDocument(DOCUMENT, (node) => readSchema(node, DOCUMENT)));

function returned(root: Root, writeShape = schemasOf(root)): JsonValue {
  return given(writeDocument(root, writeShape));
}

describe('Oak’s document returns from the model', () => {
  const found = differences(RAW, returned(ROOT));

  it('with no difference that is not in the list', () => {
    expect(faultsIn(ROOT)).toEqual([]);
    expect(notPermitted(found)).toEqual([]);
  });

  it('and each entry of the list is met, so that none outlives its reason', () => {
    expect(PERMITTED.map(({ what, is }) => [what, found.filter(is).length])).toEqual([
      ['an empty `parameters` is written as none', 1],
      // Each of these is two: one keyword gone, and another come.
      ['`example` is written as `examples`, a list of it', 2 * 122],
      ['`enum` of one value is written as `const`', 2 * 4],
    ]);
  });

  it('with the 93 references to its named schemas that its boundaries make', () => {
    const written = new Map<string, number>();
    const write = schemasOf(ROOT);
    returned(ROOT, (shape, at) => {
      const schema = write(shape, at);
      const name = schema.ok && isJsonObject(schema.value) ? schema.value['$ref'] : undefined;
      if (typeof name === 'string') {
        written.set(name, (written.get(name) ?? 0) + 1);
      }
      return schema;
    });

    expect([...written]).toEqual([
      ['#/components/schemas/error.BAD_REQUEST', 31],
      ['#/components/schemas/error.UNAUTHORIZED', 31],
      ['#/components/schemas/error.NOT_FOUND', 31],
    ]);
  });
});

function firstOperation(): Steps {
  const paths = membersOf(rawAt(['paths'])) ?? new Map<string, JsonValue>();
  const [path = ''] = paths.keys();
  const [method = ''] = membersOf(paths.get(path))?.keys() ?? [];
  return ['paths', path, method];
}

/** Where the document's first operation is. */
const FIRST = firstOperation();

describe('the comparison sees what the model or its writer lost', () => {
  function changed<K extends Kind>(
    kind: K,
    change: (is: Defined<K>['is']) => Defined<K>['is'],
  ): Root {
    const all: readonly Defined<K>[] = partsOf<K>(ROOT.definitions[kind]);
    const [first, ...rest] = all;
    if (first === undefined) {
      throw new Error('there is nothing to change');
    }
    const held = [{ ...first, is: change(first.is) }, ...rest];
    return { ...ROOT, definitions: { ...ROOT.definitions, [kind]: held } };
  }
  const places = (root: Root, writeShape = schemasOf(root)): readonly Steps[] =>
    notPermitted(differences(RAW, returned(root, writeShape))).map(({ at }) => at);

  it('a description', () => {
    const root = changed('operation', ({ description, ...rest }) => {
      expect(description).toBeDefined();
      return rest;
    });

    expect(places(root)).toEqual([[...FIRST, 'description']]);
  });

  it('a tag of an operation', () => {
    expect(places(changed('operation', (is) => ({ ...is, tags: is.tags.slice(0, 1) })))).toEqual([
      [...FIRST, 'tags', '1'],
    ]);
  });

  it('the server', () => {
    const { entry } = ROOT;
    const root: Root =
      entry.entry === 'api'
        ? { ...ROOT, entry: { ...entry, api: { ...entry.api, servers: [] } } }
        : ROOT;

    expect(places(root)).toEqual([['servers']]);
  });

  /** The schemas' writer, with the first shape of some kind written from a changed one. */
  function changing(change: (shape: Shape) => Shape | undefined): WriteShape {
    const write = schemasOf(ROOT);
    let left = 1;
    return (shape, at) => {
      const other = left === 0 ? undefined : change(shape);
      left -= other === undefined ? 0 : 1;
      return write(other ?? shape, at);
    };
  }

  it('a reference, written as what it refers to', () => {
    const inPlace = changing((shape) => {
      const { target } = shape.kind === 'reference' ? shape.edge : {};
      return target?.state === 'resolved' ? definitionAt(ROOT, 'shape', target.to)?.is : undefined;
    });
    const schema = [...FIRST, 'responses', '400', 'content', 'application/json', 'schema'];

    const found = places(ROOT, inPlace);

    // The reference is gone, and every keyword of the schema it named stands in its place.
    expect(found).toHaveLength(8);
    expect(new Set(found.map((at) => JSON.stringify(at)))).toEqual(
      new Set(
        [
          '$ref',
          'type',
          'title',
          'description',
          'examples',
          'properties',
          'required',
          'additionalProperties',
        ].map((keyword) => JSON.stringify([...schema, keyword])),
      ),
    );
  });

  it('a description inside a schema', () => {
    const found = places(
      ROOT,
      changing((shape) => changedInside(shape, withoutDescription)),
    );

    expect(found).toHaveLength(1);
    expect(found[0]?.slice(-2)).toEqual(['schema', 'description']);
  });

  it('one value of a list of them', () => {
    const found = places(
      ROOT,
      changing((shape) => changedInside(shape, withoutAValue)),
    );

    expect(found).toHaveLength(1);
    expect(found[0]?.at(-2)).toBe('enum');
  });
});

type Change = (shape: Shape) => Shape | undefined;

/** A shape with the first change that can be made inside it, or nothing where there is none. */
function changedInside(shape: Shape, change: Change): Shape | undefined {
  const own = change(shape);
  if (own !== undefined) {
    return own;
  }
  if (shape.kind === 'said') {
    const of = changedInside(shape.of, change);
    return of && saying(shape.said, of);
  }
  const { object, array } = shape.kind === 'by-kind' ? shape.kinds : {};
  if (array !== undefined && array !== 'any' && array.after !== 'unstated') {
    const after = changedInside(array.after, change);
    return after && { kind: 'by-kind', kinds: { array: { ...array, after } } };
  }
  if (object === undefined || object === 'any') {
    return undefined;
  }
  for (const [name, field] of object.fields ?? []) {
    const inner = changedInside(field.shape, change);
    if (inner !== undefined) {
      const fields = new Map(object.fields).set(name, { ...field, shape: inner });
      return { kind: 'by-kind', kinds: { object: { ...object, fields } } };
    }
  }
  return undefined;
}

/** Text only, since an object's own words are outside its properties. */
const withoutDescription: Change = (shape) => {
  if (shape.kind !== 'said' || shape.of.kind !== 'by-kind' || shape.of.kinds.string === undefined) {
    return undefined;
  }
  const { description, ...said } = shape.said;
  return description === undefined ? undefined : { ...shape, said };
};

const withoutAValue: Change = (shape) =>
  shape.kind === 'values' && shape.values.length > 2
    ? ofValues(shape.values.slice(0, -1))
    : undefined;

it('as JSON Schema of its own, Oak’s document is refused until it has been closed', () => {
  const open = writeJsonSchemas(ROOT);
  const { root, places } = given(closeObjects(ROOT));

  expect(open.ok ? [] : [...new Set(open.error.map(({ why }) => why.because))]).toEqual([
    'unstated',
  ]);
  expect(places).toHaveLength(1);
  expect(writeJsonSchemas(root).ok).toBe(true);
});
