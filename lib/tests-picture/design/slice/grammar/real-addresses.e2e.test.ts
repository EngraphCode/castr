/**
 * Every path and every server's address of every real document the library holds, read to its
 * parts and printed again, is the text it was.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { CORE_SCHEMA, load, mergeTag } from 'js-yaml';
import { describe, expect, it } from 'vitest';

import { isJsonValue } from '../../../refusals/judge.js';
import type { JsonValue } from '../../../refusals/judge.js';
import { membersOf } from '../proof/from-zod.js';

import { kindOfPathsKey, printTemplate, readTemplate } from './path-template.js';

const LIBRARY = fileURLToPath(new URL('../../../../', import.meta.url));
/** The documents others published, and the library's examples of OpenAPI. */
const FOLDERS = [
  'examples/openapi',
  'tests-fixtures/openapi-samples/real-world',
  'tests-transforms/__fixtures__/arbitrary',
  'tests-transforms/__fixtures__/corpus',
  'tests-transforms/__fixtures__/library',
];
const FORMATS: ReadonlySet<string> = new Set(['.json', '.yaml', '.yml']);

/** One of the documents merges one mapping into another. */
const SCHEMA = CORE_SCHEMA.withTags(mergeTag);

/**
 * Every file of those folders that holds data, read by `js-yaml`, which takes JSON too. Some
 * hold what the slice's own reader does not read yet, and their addresses count as well.
 */
const DOCUMENTS: readonly JsonValue[] = FOLDERS.flatMap((folder) =>
  readdirSync(join(LIBRARY, folder), { recursive: true, encoding: 'utf8' })
    .filter((name) => FORMATS.has(extname(name)))
    .map((name) => {
      const value = load(readFileSync(join(LIBRARY, folder, name), 'utf8'), { schema: SCHEMA });
      if (!isJsonValue(value)) {
        throw new Error(`${folder}/${name} holds no JSON value`);
      }
      return value;
    }),
);

function pathsOf(document: JsonValue): readonly string[] {
  const keys = [...membersOf(membersOf(document).get('paths')).keys()];
  return keys.filter((key) => kindOfPathsKey(key) === 'path');
}

/** The addresses of the servers stated anywhere: by the API, a path or an operation. */
function serversOf(value: JsonValue): readonly string[] {
  const members = membersOf(value);
  const stated = [...membersOf(members.get('servers')).values()].flatMap((server) => {
    const url = membersOf(server).get('url');
    return typeof url === 'string' ? [url] : [];
  });
  return [...stated, ...[...members.values()].flatMap(serversOf)];
}

/** The address printed from its parts, or why it has none. */
function returned(text: string): string {
  const read = readTemplate(text);
  return read.ok ? printTemplate(read.value) : read.error.why;
}

describe('an address of a real document, read and printed, is the text it was', () => {
  const paths = DOCUMENTS.flatMap(pathsOf);
  const servers = DOCUMENTS.flatMap(serversOf);

  it('each path', () => {
    expect(paths.map(returned)).toEqual(paths);
    expect(paths).toHaveLength(647);
  });

  it('each server', () => {
    expect(servers.map(returned)).toEqual(servers);
    expect(servers).toHaveLength(90);
  });
});
