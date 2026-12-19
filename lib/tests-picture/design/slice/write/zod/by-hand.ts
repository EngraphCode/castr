/**
 * What the tests of the Zod writer share: documents written by hand, and the printed
 * module put in a folder of its own and loaded.
 */

import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import * as z from 'zod';

import { at, named } from '../../../build.js';
import { NOTHING } from '../../../build-boundary.js';
import type { EdgeTo } from '../../../model.js';
import type { Use } from '../../../boundary.js';
import type { Defined, Definitions, Kind, Root } from '../../../root.js';

import { writeZodModule } from './module.js';

const NO_DEFINITIONS: Definitions = {
  shape: [],
  'path-item': [],
  operation: [],
  parameter: [],
  header: [],
  body: [],
  media: [],
  response: [],
  example: [],
  follow: [],
  callback: [],
  scheme: [],
  tag: [],
};

/** A document of these definitions, each path item of them at the path it is named. */
export function document(definitions: Partial<Definitions>): Root {
  const paths = (definitions['path-item'] ?? []).flatMap(({ id }) => {
    const [step] = id.place;
    return step?.step === 'named'
      ? [
          {
            path: [{ part: 'text', text: step.name } as const],
            item: use('path-item', step.name),
          },
        ]
      : [];
  });
  return {
    entry: {
      entry: 'api',
      api: {
        title: 'An API',
        version: '1',
        servers: [],
        security: [],
        tags: [],
        paths,
        webhooks: NOTHING,
        informationExtensions: NOTHING,
        componentsExtensions: NOTHING,
        pathsExtensions: NOTHING,
        extensions: NOTHING,
      },
    },
    definitions: { ...NO_DEFINITIONS, ...definitions },
    resources: [],
    record: { written: [], places: [], closed: [], ignored: [], unsaid: [] },
  };
}

export function held<K extends Kind>(name: string, is: Defined<K>['is']): Defined<K> {
  return { id: at(named(name)), aliases: [], is };
}

export function use<K extends Kind>(kind: K, name: string): Use<K> {
  const edge: EdgeTo<K> = { kind, target: { state: 'resolved', to: at(named(name)) } };
  return { edge };
}

/** The text of a document's module, or an error where it was refused. */
export function printed(root: Root): string {
  const written = writeZodModule(root);
  if (!written.ok) {
    throw new Error('the document was refused', { cause: written.error });
  }
  return written.value;
}

const TEMPORARY = join(import.meta.dirname, '../../../../.tmp');

/** A folder of these files, which is the caller's to remove. It is here so that Zod is found. */
export function folderOf(files: Readonly<Record<string, string>>): string {
  mkdirSync(TEMPORARY, { recursive: true });
  const folder = mkdtempSync(join(TEMPORARY, 'zod-'));
  for (const [name, text] of Object.entries(files)) {
    writeFileSync(join(folder, name), text);
  }
  return folder;
}

export async function loadFrom(folder: string, name: string): Promise<unknown> {
  return import(pathToFileURL(join(folder, name)).href);
}

/** The schema at an address of a loaded module. */
export function schemaAt(module: unknown, ...address: readonly string[]): z.ZodType {
  let found = module;
  for (const key of address) {
    const entries = typeof found === 'object' && found !== null ? Object.entries(found) : [];
    found = new Map<string, unknown>(entries).get(key);
  }
  if (!(found instanceof z.ZodType)) {
    throw new TypeError('no schema at this address', { cause: address });
  }
  return found;
}
