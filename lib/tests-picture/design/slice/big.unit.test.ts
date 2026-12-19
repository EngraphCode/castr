/**
 * Documents as large and as deep as a generator might make them: each ends soon, or is
 * refused where it goes too deep. A time limit here is many times what the work takes; what
 * it stands against doubles at each level.
 */

import { describe, expect, it } from 'vitest';

import { faultsIn } from '../root.js';
import type { Root } from '../root.js';

import { closeObjects } from './close.js';
import { readDocument } from './read/boundary.js';
import { readSchema } from './read/schema.js';
import { readText } from './read/source.js';
import type { Read } from './read/source.js';
import { alone, writeJsonSchemas } from './write/json-schema/document.js';
import { writeDocument } from './write/openapi/document.js';
import { schemasOf } from './write/openapi/schema.js';
import { writeTypesModule } from './write/types/module.js';
import { writeZodModule } from './write/zod/module.js';

type Schemas = Readonly<Record<string, object>>;

const TEXT = { type: 'string' };
const LEAF = { type: 'object', properties: { a: TEXT } };
const CLOSED = { ...LEAF, additionalProperties: false };

function to(name: string): object {
  return { $ref: `#/components/schemas/${name}` };
}

function read(schemas: Schemas): Read<Root> {
  const text = JSON.stringify({
    openapi: '3.1.0',
    info: { title: 'Big', version: '1' },
    paths: {},
    components: { schemas },
  });
  const source = readText(text, 'json');
  return source.ok ? readDocument(source.value, (node) => readSchema(node, source.value)) : source;
}

/** A document that is read, and holds together. */
function rootOf(schemas: Schemas): Root {
  const root = read(schemas);
  if (!root.ok) {
    throw new Error('the document was refused', { cause: root.error });
  }
  expect(faultsIn(root.value)).toEqual([]);
  return root.value;
}

/** This many schemas, each made of a reference to the next, and the last one. */
function chain(
  length: number,
  name: string,
  each: (next: object) => object,
  last: object,
): Schemas {
  return Object.fromEntries(
    Array.from({ length }, (_, index) => [
      `${name}${index}`,
      index === length - 1 ? last : each(to(`${name}${index + 1}`)),
    ]),
  );
}

const twice = (next: object): object => ({ anyOf: [next, next] });

/** What each writer makes of a document, once it is closed. */
function writtenOf(root: Root): Readonly<Record<string, { readonly ok: boolean }>> {
  const closed = closeObjects(root);
  if (!closed.ok) {
    throw new Error('the document was not closed', { cause: closed.error });
  }
  const json = writeJsonSchemas(closed.value.root);
  return {
    zod: writeZodModule(closed.value.root),
    types: writeTypesModule(closed.value.root),
    json,
    alone: json.ok ? alone(json.value, 'components', 'N0') : json,
    openapi: writeDocument(root, schemasOf(root)),
  };
}

const ALL_WRITTEN = {
  zod: { ok: true },
  types: { ok: true },
  json: { ok: true },
  alone: { ok: true },
  openapi: { ok: true },
};

describe('a long chain of named schemas', () => {
  it('is looked through for faults, and each part of as many paths', () => {
    const names = Array.from({ length: 5000 }, (_, index) => `N${index}`);
    const ok = { description: 'ok' };
    const text = JSON.stringify({
      openapi: '3.1.0',
      info: { title: 'Big', version: '1' },
      paths: Object.fromEntries(
        names.map((name) => [`/${name}`, { get: { operationId: name, responses: { 200: ok } } }]),
      ),
      components: { schemas: chain(5000, 'N', (next) => next, CLOSED) },
    });
    const source = readText(text, 'json');
    const root = source.ok
      ? readDocument(source.value, (node) => readSchema(node, source.value))
      : source;

    expect(root.ok && faultsIn(root.value)).toEqual([]);
  });

  it('is written whole, where objects stand between', () => {
    const next = (schema: object): object => ({ type: 'object', properties: { next: schema } });

    expect(writtenOf(rootOf(chain(1500, 'N', next, CLOSED)))).toMatchObject(ALL_WRITTEN);
  });

  // Levels are counted from a name to the last: a list and the reference in it are two.
  const FORMS = [
    ['bare references', 201, (next: object) => next],
    ['lists', 101, (next: object) => ({ type: 'array', items: next })],
    ['choices', 101, (next: object) => ({ anyOf: [next, CLOSED] })],
  ] as const;

  it.each(FORMS)('has types to 200 levels with none between, of %s', (_name, length, each) => {
    expect(writtenOf(rootOf(chain(length, 'N', each, CLOSED)))).toMatchObject(ALL_WRITTEN);
  });

  it.each(FORMS)('has none further, and says where, of %s', (_name, length, each) => {
    const why = 'it goes too far with no object between';
    const at = { definition: { place: [{ step: 'named', name: 'N0' }] } };

    expect(writtenOf(rootOf(chain(length + 1, 'N', each, CLOSED)))).toMatchObject({
      ...ALL_WRITTEN,
      types: { ok: false, error: [{ kind: 'NOT-YET-BUILT', why: { because: why }, at }] },
    });
  });

  it.each(FORMS)('is written by the rest at any length, of %s', (_name, _length, each) => {
    expect(writtenOf(rootOf(chain(1500, 'N', each, CLOSED)))).toMatchObject({
      ...ALL_WRITTEN,
      types: { ok: false },
    });
  });
});

/** What refuses a closing, in an order of its own, so that each is compared with one other. */
function placesIn(closed: ReturnType<typeof closeObjects>): readonly string[] {
  return closed.ok ? [] : closed.error.map((refusal) => JSON.stringify(refusal)).sort();
}

describe('a choice of the same schemas by many ways', () => {
  const beside = (schema: object): Schemas => ({ A: { type: 'object', ...schema } });

  it('is answered once for each, where every way accounts for the keys', () => {
    const root = rootOf({
      ...beside({ anyOf: [to('N0'), CLOSED] }),
      ...chain(60, 'N', twice, CLOSED),
    });
    const closed = closeObjects(root);

    expect(closed).toMatchObject({ ok: true, value: { places: [] } });
    expect(writeJsonSchemas(closed.ok ? closed.value.root : root).ok).toBe(true);
  });

  it('is answered once for each pair, where no two ways are apart', () => {
    const root = rootOf({
      A: { anyOf: [to('N0'), to('M0'), { type: 'object', properties: { b: TEXT } }] },
      ...chain(60, 'N', twice, LEAF),
      ...chain(60, 'M', twice, LEAF),
    });

    expect(closeObjects(root)).toMatchObject({ ok: false });
  });

  it('is refused in the same places, whichever way round its schemas stand', () => {
    const schemas = {
      A: { anyOf: [to('N0'), { type: 'object', properties: { b: TEXT } }] },
      ...chain(800, 'N', (next) => ({ anyOf: [next, LEAF] }), LEAF),
    };
    const around = Object.fromEntries(Object.entries(schemas).reverse());
    const [one, other] = [closeObjects(rootOf(schemas)), closeObjects(rootOf(around))];

    expect(one.ok).toBe(false);
    expect(placesIn(other)).toEqual(placesIn(one));
  });
});

describe('the depth of a document', () => {
  const nested = (depth: number, each: (inner: object) => object): Schemas => {
    let schema: object = TEXT;
    for (let level = 0; level < depth; level += 1) {
      schema = each(schema);
    }
    return { N0: schema };
  };
  // The steps that cost a writer most for each level, and those that cost it least.
  const FORMS = [
    ['objects', 47, (a: object) => ({ type: 'object', description: 'D', properties: { a } })],
    ['lists', 94, (items: object) => ({ type: 'array', description: 'D', minItems: 1, items })],
    ['choices', 47, (inner: object) => ({ description: 'D', anyOf: [inner, { type: 'null' }] })],
  ] as const;

  it.each(FORMS)('is written whole, to the deepest that is read, of %s', (_name, depth, each) => {
    expect(writtenOf(rootOf(nested(depth, each)))).toMatchObject(ALL_WRITTEN);
  });

  it.each(FORMS)('is refused one further, at its place, of %s', (_name, depth, each) => {
    expect(read(nested(depth + 1, each))).toMatchObject({
      ok: false,
      error: [{ kind: 'NOT-YET-BUILT', at: { where: { line: 1 } }, why: { of: 'deeper nesting' } }],
    });
  });

  it('is refused however far it goes', () => {
    expect(readText('['.repeat(200_000) + ']'.repeat(200_000), 'json')).toMatchObject({
      ok: false,
      error: [{ at: { where: { line: 1, column: 100 } }, why: { of: 'deeper nesting' } }],
    });
  });
});
