/**
 * The import rule that keeps the picture and Castr's source apart. Each test writes a
 * small tree of its own, with one import in it, and runs dependency-cruiser on it with
 * this package's own settings.
 */

import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { describe, it, expect } from 'vitest';

import { isJsonObject } from './rows/json.js';

const run = promisify(execFile);
const PACKAGE = new URL('../', import.meta.url);
const CRUISER = fileURLToPath(
  new URL('node_modules/dependency-cruiser/bin/dependency-cruise.mjs', PACKAGE),
);
const SETTINGS = fileURLToPath(new URL('.dependency-cruiser.cjs', PACKAGE));

const SOURCE = 'src/index.ts';
const PICTURE = 'tests-picture/cases/projection.ts';
const DOOR = 'tests-picture/cases/today-generator.ts';

function violationsIn(report: unknown): readonly string[] {
  const summary = isJsonObject(report) ? report['summary'] : undefined;
  const violations = isJsonObject(summary) ? summary['violations'] : undefined;
  if (!Array.isArray(violations)) {
    throw new Error('the report has no list of violations');
  }
  return violations.map((violation: unknown) => {
    const rule = isJsonObject(violation) ? violation['rule'] : undefined;
    return isJsonObject(rule) && isJsonObject(violation)
      ? `${String(rule['severity'])}: ${String(violation['from'])} -> ${String(violation['to'])}`
      : 'a violation of no rule';
  });
}

/** What the rules report where the one import in the tree is of `to`, made by `from`. */
async function reportedFor(
  from: string,
  importing: string,
  to: string,
): Promise<readonly string[]> {
  const tree = await mkdtemp(join(tmpdir(), 'import-pairs-'));
  try {
    for (const file of [from, to]) {
      await mkdir(dirname(join(tree, file)), { recursive: true });
    }
    await writeFile(join(tree, 'tsconfig.json'), '{}', 'utf8');
    await writeFile(
      join(tree, to),
      'export type Thing = string;\nexport const thing = 1;\n',
      'utf8',
    );
    await writeFile(join(tree, from), `${importing}\n`, 'utf8');
    const report = join(tree, 'report.json');
    // The report is written to a file and the command's exit code says nothing, because
    // the JSON reporter exits 0 whatever it finds.
    await run(
      process.execPath,
      [CRUISER, 'src', 'tests-picture', '--config', SETTINGS, '-T', 'json', '-f', report],
      { cwd: tree },
    );
    const parsed: unknown = JSON.parse(await readFile(report, 'utf8'));
    return violationsIn(parsed);
  } finally {
    await rm(tree, { recursive: true, force: true });
  }
}

describe("the picture and Castr's source", () => {
  it('are reported where a file of the picture imports the source', async () => {
    const reported = await reportedFor(
      PICTURE,
      "import { thing } from '../../src/index.js';\nexport const held = thing;",
      SOURCE,
    );

    expect(reported).toEqual([`error: ${PICTURE} -> ${SOURCE}`]);
  }, 30_000);

  it('are reported where only a type is imported', async () => {
    const reported = await reportedFor(
      PICTURE,
      "import type { Thing } from '../../src/index.js';\nexport type Held = Thing;",
      SOURCE,
    );

    expect(reported).toEqual([`error: ${PICTURE} -> ${SOURCE}`]);
  }, 30_000);

  it('are reported where the source imports the picture', async () => {
    const reported = await reportedFor(
      SOURCE,
      "import { thing } from '../tests-picture/cases/projection.js';\nexport const held = thing;",
      PICTURE,
    );

    expect(reported).toEqual([`error: ${SOURCE} -> ${PICTURE}`]);
  }, 30_000);

  it("are not reported where today's generator imports the source", async () => {
    const reported = await reportedFor(
      DOOR,
      "import { thing } from '../../src/index.js';\nexport const held = thing;",
      SOURCE,
    );

    expect(reported).toEqual([]);
  }, 30_000);

  it("are reported where the source imports today's generator", async () => {
    const reported = await reportedFor(
      SOURCE,
      "import { thing } from '../tests-picture/cases/today-generator.js';\nexport const held = thing;",
      DOOR,
    );

    expect(reported).toEqual([`error: ${SOURCE} -> ${DOOR}`]);
  }, 30_000);
});
