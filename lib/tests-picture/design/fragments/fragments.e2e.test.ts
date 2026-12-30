/**
 * The fragments on reference identity and on evaluation that is not local to one node, which
 * SPEC-N-1 names: that each is a value, and that those whose schemas decide something decide as
 * Ajv does on the document as the note states it. It reads the note, so it is an end-to-end test.
 */

import { readFileSync } from 'node:fs';

import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';

import { caseOf, readCaseDocuments } from '../../cases/case-documents.js';
import { wholeDocument } from '../../cases/openapi-cases.js';
import type { JsonValue } from '../../refusals/judge.js';
import { isJsonObject } from '../../rows/json.js';
import { at, inResource, named } from '../build.js';
import { VALUES } from '../cases-as-values.js';
import { asStated } from '../evaluate.js';
import { A14 } from '../fragments-as-values.js';
import type { DefinitionId, Model } from '../model.js';
import type { Root } from '../root.js';
import { readDocument } from '../slice/read/boundary.js';
import { readSchema } from '../slice/read/schema.js';
import { readText } from '../slice/read/source.js';

import * as acrossDocuments from './across-documents.js';
import * as byAddress from './by-address.js';
import * as byName from './by-name.js';

const NOTE = new URL(
  '../../../../.agent/analysis-and-reports/model-design-cases-2026-11-25.md',
  import.meta.url,
);
const CASES = readCaseDocuments(readFileSync(NOTE, 'utf8'));

function documentOf(id: string): JsonValue {
  const [first] = caseOf(CASES, id).json;
  if (first === undefined) {
    throw new Error(`case ${id} has no document`);
  }
  return first;
}

function entered(root: Root, entry: DefinitionId): Model {
  return {
    entry,
    definitions: root.definitions.shape.map(({ id, aliases, is }) => ({ id, aliases, shape: is })),
    resources: root.resources,
    record: root.record,
  };
}

describe('the fragments of sections A and B', () => {
  it('are each a value', () => {
    const named = { ...VALUES, A14, ...byAddress, ...byName, ...acrossDocuments };
    const asked = CASES.map(({ id }) => id).filter((id) => /^[AB]\d/.test(id));

    expect(asked).toHaveLength(38);
    expect(asked.filter((id) => !(id in named))).toEqual([]);
  });
});

describe('a fragment whose schemas decide something', () => {
  const VALUES_TRIED: readonly JsonValue[] = [
    {},
    { owner: {} },
    { owner: 'a' },
    { owner: 1 },
    { kind: 'Cat' },
    { petType: 'Cat' },
    { petType: 'Dog' },
    { petType: 1 },
    'a',
    1,
  ];

  it.each([
    ['A1', 'Pet', byAddress.A1],
    ['A1', 'Person', byAddress.A1],
    ['A9', 'Cat', byName.A9],
    ['A10', 'pet.v2-draft', byAddress.A10],
    ['A10', 'class', byAddress.A10],
    ['A12', 'T', byAddress.A12],
    ['A13', 'Pet', byAddress.A13],
    ['A16', 'Pet', byName.A16],
    ['A16', 'Cat', byName.A16],
    ['A16', 'OtherPet', byName.A16],
  ])('%s: %s decides as Ajv does on the document itself', (id, name, root) => {
    const source = documentOf(id);
    const ajv = new Ajv2020({ strict: false });
    ajv.addSchema(isJsonObject(source) ? source : {}, 'https://example.com/description');
    const judge = ajv.compile({
      $ref: `https://example.com/description#/components/schemas/${name}`,
    });
    const held = entered(root, at(named(name)));
    const decided = VALUES_TRIED.map((value) => asStated(held, { present: true, value }).accepted);

    expect(decided).toEqual(VALUES_TRIED.map((value) => judge(value)));
    expect(new Set(decided).size).toBe(2);
  });

  it('A9 refuses what two of its schemas accept, whatever its key says', () => {
    const held = entered(byName.A9, at(named('Pet')));

    expect(asStated(held, { present: true, value: { kind: 'Cat' } }).accepted).toBe(false);
  });
});

describe('a fragment the reader reads', () => {
  it.each([
    ['A1', byAddress.A1],
    ['A10', byAddress.A10],
  ])('%s is the value written by hand', (id, root) => {
    const whole = wholeDocument(documentOf(id), '3.1.2');
    const text = JSON.stringify({ paths: {}, ...(isJsonObject(whole) ? whole : {}) });
    const source = readText(text, 'json');
    const read = source.ok
      ? readDocument(source.value, (node) => readSchema(node, source.value))
      : source;

    expect(read.ok && read.value.definitions).toEqual(root.definitions);
  });
});

describe('B5: a reference in scope', () => {
  it('is open where the tree is entered by itself, and closed through the strict tree', () => {
    const [strict] = Object.values(VALUES['B5'] ?? {});
    const value = { children: [{ extra: 1 }] };
    const tree = inResource('https://example.com/tree');

    expect(strict && asStated(strict, { present: true, value }).accepted).toBe(false);
    expect(strict && asStated({ ...strict, entry: tree }, { present: true, value }).accepted).toBe(
      true,
    );
  });
});
