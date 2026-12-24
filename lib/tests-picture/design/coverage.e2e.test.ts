/**
 * The coverage map, held to the computed lists and to the prototype's own elements.
 *
 * The lists are recomputed from the pinned definitions of the formats and the elements
 * are read from `model.ts` through the compiler, so this is an end-to-end test.
 */

import { fileURLToPath } from 'node:url';

import { Project } from 'ts-morph';
import { describe, it, expect } from 'vitest';

import { loadDefinition } from '../rows/definitions.js';
import type { Inventory } from '../rows/inventory.js';
import {
  dialect2020OwnNames,
  openApi31Objects,
  openApi31SchemaVocabulary,
  openApi32Objects,
  openApi32SchemaVocabulary,
  draft07Keywords,
  draft07TypeValues,
  schemaKeywords,
  schemaTypeValues,
} from '../rows/published-rows.js';
import { readJsonSchemaTextConstructs } from '../rows/json-schema-text-constructs.js';
import { readOpenApiTextConstructs } from '../rows/openapi-text-constructs.js';
import { readZodConstructs } from '../rows/zod-constructs.js';

import { GROUPS, SETTLED, entriesOf } from './coverage.js';
import { misplaced, owedIn } from './coverage-map/kinds.js';
import type { ListName } from './coverage-map/kinds.js';
import { elements } from './elements.js';

const ZOD = readZodConstructs();

/** The kinds of an inventory: each field, each object's keys, and each object's extensions. */
function kindsOf(inventory: Inventory): readonly string[] {
  return inventory.objects.flatMap((object) => [
    ...object.fields.map((field) => `${object.name}.${field.name}`),
    ...(object.keyedBy.length > 0 ? [`${object.name}[key]`] : []),
    ...(object.extensible ? [`${object.name}[x-]`] : []),
  ]);
}

const OPENAPI_32 = kindsOf(openApi32Objects(loadDefinition));
const OPENAPI_31 = kindsOf(openApi31Objects(loadDefinition));

const VOCABULARY_32 = kindsOf(openApi32SchemaVocabulary(loadDefinition));
const VOCABULARY_31 = kindsOf(openApi31SchemaVocabulary(loadDefinition));

/** The kinds of each list. A list with no kinds here does not compile. */
const LISTS: Readonly<Record<ListName, readonly string[]>> = {
  'Draft 2020-12 keyword': schemaKeywords(loadDefinition).map((one) => one.keyword),
  'Draft-07 keyword': draft07Keywords(loadDefinition).map((one) => one.keyword),
  'JSON Schema type': schemaTypeValues(loadDefinition),
  'Draft 2020-12 name outside its vocabularies': dialect2020OwnNames(loadDefinition).map(
    (one) => one.name,
  ),
  OpenAPI: OPENAPI_32,
  'OpenAPI schema vocabulary': VOCABULARY_32,
  'Zod schema': ZOD.schemas.map((one) => one.name),
  'Zod check': ZOD.checks.map((one) => one.name),
  'JSON Schema text': readJsonSchemaTextConstructs()
    .filter((row) => row.disposition === 'holds' || row.disposition === 'default')
    .map((row) => row.id),
  'OpenAPI text': readOpenApiTextConstructs()
    .constructs.filter((row) => row.disposition === 'holds' || row.disposition === 'default')
    .map((row) => row.id),
};

const NAMES: readonly ListName[] = [
  'Draft 2020-12 keyword',
  'Draft-07 keyword',
  'JSON Schema type',
  'Draft 2020-12 name outside its vocabularies',
  'OpenAPI',
  'OpenAPI schema vocabulary',
  'Zod schema',
  'Zod check',
  'JSON Schema text',
  'OpenAPI text',
];

const ENTRIES = NAMES.flatMap((list) => entriesOf(list).map((one) => ({ list, ...one })));

describe('the elements of the prototype', () => {
  const known = elements();

  it('are its types, their properties, and the members of a union by their literal', () => {
    expect(
      ['ObjectPart', 'ObjectPart.rest', 'Shape[when]', 'Shape[rest-of].keys'].filter(
        (name) => !known.has(name),
      ),
    ).toEqual([]);
  });

  it('do not include a name the types do not have', () => {
    expect(
      ['Shape[keyed]', 'ObjectPart.additional', 'Table'].filter((name) => known.has(name)),
    ).toEqual([]);
  });
});

/** Compiles one shape beside the prototype and counts what the compiler objects to in it. */
function objectionsTo(shape: string): number {
  const project = new Project({ compilerOptions: { strict: true, noEmit: true } });
  const beside = (name: string): string => fileURLToPath(new URL(name, import.meta.url));
  project.addSourceFileAtPath(beside('model.ts'));
  const file = project.createSourceFile(
    beside('in-memory-shape.ts'),
    `import type { Shape } from './model.js';\nexport const shape: Shape = ${shape};`,
  );
  return file.getPreEmitDiagnostics().length;
}

describe('the examples a schema gives', () => {
  it('are a list of values, said of its shape', () => {
    expect(
      objectionsTo(
        "{ kind: 'said', said: { examples: [{ kind: 'string', value: 'a' }, { kind: 'null' }] }, of: { kind: 'every' } }",
      ),
    ).toBe(0);
  });

  it('are a list of one where there is one, even if that one is an array', () => {
    const one = "{ kind: 'array', items: [{ kind: 'string', value: 'a' }] }";

    expect(
      objectionsTo(`{ kind: 'said', said: { examples: [${one}] }, of: { kind: 'every' } }`),
    ).toBe(0);
    expect(
      objectionsTo(`{ kind: 'said', said: { examples: ${one} }, of: { kind: 'every' } }`),
    ).toBeGreaterThan(0);
  });
});

describe('the coverage map', () => {
  it.each(NAMES)('has one entry for every kind of the list "%s", and no other', (list) => {
    expect(misplaced(LISTS[list], entriesOf(list))).toEqual([]);
  });

  it('has an entry for every type value of Draft-07, which are those of Draft 2020-12', () => {
    expect(misplaced(draft07TypeValues(loadDefinition), entriesOf('JSON Schema type'))).toEqual([]);
  });

  it('names only elements the prototype has', () => {
    const known = elements();
    const named = ENTRIES.flatMap(({ entry }) => ('held' in entry ? entry.held : []));

    expect([...new Set(named.filter((element) => !known.has(element)))]).toEqual([]);
  });

  it('has every kind of OpenAPI 3.1 among those of 3.2', () => {
    expect(OPENAPI_31.filter((kind) => !OPENAPI_32.includes(kind))).toEqual([]);
    expect(VOCABULARY_31.filter((kind) => !VOCABULARY_32.includes(kind))).toEqual([]);
  });

  it('cites a clause of the specification for every kind it puts outside the model', () => {
    const uncited = ENTRIES.filter(
      ({ entry }) => 'refused' in entry && !/^SPEC-[A-Z]+-\d+/.test(entry.refused),
    ).map(({ list, kind }) => `${list} ${kind}`);

    expect(uncited).toEqual([]);
  });

  it('owes in its groups every kind it owes, and owes nothing it calls settled', () => {
    const owed = ENTRIES.filter(({ entry }) => 'owed' in entry).map(
      ({ list, kind }) => `${list} ${kind}`,
    );

    expect(SETTLED.flatMap(([unit, kinds]) => owedIn({ unit, kinds }))).toEqual([]);
    expect(new Set(GROUPS.flatMap(owedIn))).toEqual(new Set(owed));
  });

  it('gives each group a unit of its own', () => {
    expect(new Set(GROUPS.map(({ unit }) => unit)).size).toBe(GROUPS.length);
  });
});
