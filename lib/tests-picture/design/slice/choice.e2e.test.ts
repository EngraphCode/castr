/**
 * Choices, from a document's text to output that is compiled and run.
 *
 * `anyOf` takes a value that any branch takes, and `oneOf` one that exactly one takes. The
 * two differ only on a value that two branches take. The branches of Oak's own choices
 * never overlap, so Oak's document cannot tell them apart: the branches here do overlap.
 * Every object here states its own policy for unknown keys.
 */

import { factory, isUnionTypeNode } from 'typescript';
import { describe, expect, it } from 'vitest';

import { NONE, ROOT, STRING, all, at, fields, named, object, ref } from '../build.js';
import type { Shape } from '../model.js';

import {
  MODES,
  broken,
  callInstead,
  compileSchemas,
  decide,
  disagreementsIn,
  objections,
  report,
} from './proof/agree.js';
import { judge } from './proof/samples.js';
import { readSchema } from './read/schema.js';
import { readText } from './read/source.js';
import { notYetBuilt } from './write/refusal.js';
import { writeType } from './write/types/schema.js';
import { DefinitionWriter } from './write/zod/definitions.js';

/** Two closed objects that both take `{ a, b }`, and each of which takes what the other refuses. */
const OVERLAPPING = ['a', 'b'].map((key) => ({
  type: 'object',
  properties: { a: { type: 'string' }, b: { type: 'string' } },
  required: [key],
  additionalProperties: false,
}));
const BOTH = { a: 's', b: 's' };

const SCHEMAS = {
  any: { anyOf: OVERLAPPING },
  one: { oneOf: OVERLAPPING },
  'an object, any': { type: 'object', anyOf: OVERLAPPING },
  'an object, one': { type: 'object', oneOf: OVERLAPPING, description: 'One of two' },
  'words, any': { anyOf: [{ enum: ['x', 'y'], type: 'string' }, { type: 'string' }] },
  'words, one': {
    oneOf: [
      { type: 'string', enum: ['x', 'y'] },
      { type: 'string', enum: ['y', 'z'] },
    ],
  },
  'a choice in a choice': {
    anyOf: [
      { type: 'object', oneOf: OVERLAPPING },
      { type: 'array', items: { oneOf: OVERLAPPING } },
    ],
  },
  'a reference in a choice': {
    oneOf: [{ $ref: '#/components/schemas/one' }, { type: 'string' }],
  },
};
describe('choices, from the document to compiled output', () => {
  const compiled = compileSchemas(SCHEMAS);

  it('decides every sample as Ajv does', async () => {
    const decided = await decide(compiled);

    report(decided);
    expect(decided).toHaveLength(Object.keys(SCHEMAS).length);
    expect(disagreementsIn(decided)).toEqual([]);
  });

  it.each([
    ['any', BOTH, true],
    ['an object, any', BOTH, true],
    ['words, any', 'y', true],
    ['one', BOTH, false],
    ['an object, one', BOTH, false],
    ['words, one', 'y', false],
  ] as const)('tries on `%s` a value two branches take', (name, value, accepted) => {
    // Ajv judges the schema as it is written, with nothing closed first.
    const { samples } = judge(SCHEMAS[name], SCHEMAS, (raw) => raw);

    expect(samples).toContainEqual({ value, accepted });
  });

  it.each([
    ['exactly one is any', callInstead('xor', 'union')],
    ['any is exactly one', callInstead('union', 'xor')],
  ])('is caught by the samples where %s', async (_what, change) => {
    const decided = await decide(compiled, broken(compiled.schemas, change));

    expect(disagreementsIn(decided)).not.toEqual([]);
  });

  describe.each(MODES)('%s', (_mode, exact) => {
    it('has the same types in Zod as in TypeScript', async () => {
      expect(await objections(compiled, exact)).toEqual([]);
    });

    it('is caught by the compiler where a branch is dropped', async () => {
      const types = broken(compiled.types, (node) =>
        isUnionTypeNode(node) ? factory.createUnionTypeNode(node.types.slice(1)) : undefined,
      );

      expect(await objections({ ...compiled, types }, exact)).not.toEqual([]);
    });
  });
});

describe('what the reader refuses of a choice, where it stands', () => {
  const [left, right] = OVERLAPPING;

  it.each([
    ['allOf', { allOf: [left] }, [['NOT-YET-BUILT'], ['NOT-YET-BUILT', 'allOf']]],
    ['not', { type: 'object', not: left }, [['NOT-YET-BUILT', 'not']]],
    ['if', { type: 'object', if: left }, [['NOT-YET-BUILT', 'if']]],
    ['allOf beside a choice', { anyOf: [left], allOf: [right] }, [['NOT-YET-BUILT', 'allOf']]],
    ['another type', { type: 'string', oneOf: [left] }, [['NOT-YET-BUILT', 'type']]],
    ['keys with no type', { oneOf: [left], properties: {} }, [['NOT-YET-BUILT', 'properties']]],
    ['no branches', { oneOf: [] }, [['NOT-READ', 'oneOf']]],
    ['branches that are no list', { anyOf: left }, [['NOT-READ', 'anyOf']]],
    ['a branch', { anyOf: [left, 7] }, [['NOT-READ', 'anyOf', '1']]],
  ])('%s', (_what, schema, refusals) => {
    const text = readText(JSON.stringify(schema), 'json');
    const read = text.ok ? readSchema(text.value, text.value) : text;

    expect(read.ok ? [] : read.error.map(({ kind, place: { steps } }) => [kind, ...steps])).toEqual(
      refusals,
    );
  });
});

describe('what both writers refuse of a choice, where it stands', () => {
  const branch = (index: number) => ({ step: 'branch', index });
  const one = (...of: Shape[]): Shape => ({ kind: 'one', of });
  const closed = (key: string): Shape => object({ fields: fields({ [key]: STRING }), rest: NONE });
  const unstated = object({ fields: fields({ a: STRING }) });
  const { root } = compileSchemas({ x: { type: 'string' } });

  it.each<readonly [string, Shape, readonly unknown[]]>([
    ['all of several', all(closed('a'), closed('b')), []],
    ['an object with keys of its own', all(unstated, one(closed('a'))), []],
    ['two choices', all(object({}), one(closed('a')), one(closed('b'))), []],
    ['the first of several', { kind: 'first', of: [STRING] }, []],
    ['a negation', { kind: 'not', of: STRING }, []],
    ['a condition', { kind: 'when', test: STRING }, []],
    ['no branches', one(), []],
    ['a branch that leaves its keys unstated', one(closed('a'), unstated), [branch(1)]],
    [
      'an annotated branch that leaves its keys unstated',
      one({ kind: 'said', said: { title: 't' }, of: unstated }),
      [branch(0)],
    ],
    [
      'an object that is one of these, its keys unstated',
      all(object({}), one(closed('a'), unstated)),
      [branch(1), branch(1)],
    ],
    [
      'an object that is one of these, not all objects',
      all(object({}), one(closed('a'), STRING)),
      [branch(1), branch(1)],
    ],
    [
      'an object that is one of these, a reference among them',
      all(object({}), one(ref(at(named('x'))), closed('a'))),
      [branch(1), branch(0)],
    ],
  ])('%s', (_what, shape, steps) => {
    const here = { definition: ROOT, steps: [] };
    const types = writeType(shape, here, (_to, place) =>
      notYetBuilt(place, 'references', 'a reference was followed'),
    );
    const refusal = { kind: 'NOT-YET-BUILT', at: { definition: ROOT, steps } };

    expect(new DefinitionWriter(root).write(shape, here)).toMatchObject({
      ok: false,
      error: [refusal],
    });
    expect(types).toMatchObject({ ok: false, error: [refusal] });
  });
});
