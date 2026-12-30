/** The registry is read from its pinned copy: an end-to-end test. */

import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';

import { loadDefinition } from '../../rows/definitions.js';
import { isJsonObject } from '../../rows/json.js';

import { FORMAT_REGISTRY } from './format-registry.js';

const { entries } = loadDefinition('oas-format-registry-2026-12-17.json').schema;
const REGISTRY = new Map(Object.entries(isJsonObject(entries) ? entries : {}));

/** The kinds of value an entry says it is for, from the data at its head. */
function kindsOf(entry: unknown): readonly unknown[] {
  const [, head = ''] = String(entry).split('---\n');
  const data: unknown = load(head);
  return isJsonObject(data) ? [data['base_type']].flat() : [];
}

describe('OpenAPI’s registry of formats', () => {
  it('has 53 entries, and each is placed', () => {
    expect(REGISTRY.size).toBe(53);
    expect(Object.keys(FORMAT_REGISTRY).sort()).toEqual([...REGISTRY.keys()].sort());
  });

  it('has five that are only a name', () => {
    const names = Object.entries(FORMAT_REGISTRY).filter(([, entry]) => 'onlyAName' in entry);

    expect(names.map(([name]) => name)).toEqual([
      'binary',
      'commonmark',
      'decimal',
      'html',
      'password',
    ]);
  });

  it('gives each other entry the kinds of value it is held on', () => {
    const wrong = Object.entries(FORMAT_REGISTRY).filter(([name, entry]) => {
      const stated = new Set(kindsOf(REGISTRY.get(name)));
      return (
        !('onlyAName' in entry) &&
        (stated.has('string') !== (entry.text !== undefined) ||
          stated.has('number') !== (entry.number !== undefined))
      );
    });

    expect(wrong).toEqual([]);
  });
});
