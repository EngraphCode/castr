/**
 * Every runtime expression of every document of the fixtures, alone or in braces in a longer
 * text, is read and printed again as the text it was.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { CORE_SCHEMA, load, mergeTag } from 'js-yaml';
import { describe, expect, it } from 'vitest';

import { isJsonValue } from '../../../refusals/judge.js';
import type { JsonValue } from '../../../refusals/judge.js';
import { STRUCTURE_CASES } from '../../../cases/structure-cases.js';
import { membersOf } from '../proof/from-zod.js';

import { readTemplate } from './path-template.js';
import { printRuntime, readRuntime } from './runtime.js';

const LIBRARY = fileURLToPath(new URL('../../../../', import.meta.url));
const FOLDERS = ['examples/openapi', 'tests-fixtures', 'tests-transforms/__fixtures__'];
const FORMATS: ReadonlySet<string> = new Set(['.json', '.yaml', '.yml']);
const SCHEMA = CORE_SCHEMA.withTags(mergeTag);

/** A text that means to be a runtime expression, told without the parser that is on trial. */
const MEANT = /^\$(?:url|method|statusCode|request|response)(?:\.|$)/;

/** The data of a file. The language reads JSON, since one fixture says a key twice. */
function dataOf(path: string): unknown {
  const text = readFileSync(path, 'utf8');
  return extname(path) === '.json' ? JSON.parse(text) : load(text, { schema: SCHEMA });
}

function documentsIn(folder: string): readonly unknown[] {
  return readdirSync(join(LIBRARY, folder), { recursive: true, encoding: 'utf8' })
    .filter((name) => FORMATS.has(extname(name)))
    .map((name) => dataOf(join(LIBRARY, folder, name)));
}

/** Every text of a document: its strings and its keys. */
function textsOf(value: JsonValue): readonly string[] {
  if (typeof value === 'string') {
    return [value];
  }
  const members = membersOf(value);
  return [...members.keys(), ...[...members.values()].flatMap(textsOf)];
}

/** The expressions a text is or holds in braces. */
function expressionsIn(text: string): readonly string[] {
  const read = readTemplate(text);
  const parts = read.ok ? read.value : [];
  const held = parts.flatMap((part) => (part.part === 'variable' ? [part.name] : []));
  return [text, ...held].filter((one) => MEANT.test(one));
}

function returned(text: string): string | undefined {
  const read = readRuntime(text);
  return read && printRuntime(read);
}

describe('a runtime expression of a fixture, read and printed, is the text it was', () => {
  it('each, in documents and in the cases of the picture', () => {
    const documents = [
      ...FOLDERS.flatMap(documentsIn),
      ...STRUCTURE_CASES.flatMap(({ document, control }) => [document, control]),
    ];
    expect(documents.filter((one) => !isJsonValue(one))).toEqual([]);
    const expressions = documents.filter(isJsonValue).flatMap(textsOf).flatMap(expressionsIn);

    expect(expressions.map(returned)).toEqual(expressions);
    expect(new Set(expressions).size).toBe(11);
  });
});
