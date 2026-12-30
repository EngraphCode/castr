/**
 * The model answers as the judges outside Castr do, for schemas made by chance.
 *
 * Ajv is asked first, for it is quick. Where it and the model differ, Hyperjump is asked, since
 * Ajv honours a dynamic anchor at a schema's root alone and treats some left-over keys and items
 * otherwise than the specification does: the model must then answer as Hyperjump. The canonical
 * form must always answer as the model does.
 *
 * A schema that refers to itself without end has no answer ("the behavior is undefined", JSON
 * Schema Core 9.4.1). One who stops early may give one, so a value on which the model or a judge
 * runs without end is passed over.
 */

import { registerSchema, validate } from '@hyperjump/json-schema/draft-2020-12';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';

import type { JsonValue } from '../../refusals/judge.js';

import { canonical } from '../canonical.js';
import { asStated } from '../evaluate.js';
import type { Model } from '../model.js';

import type { JsonObject } from './members.js';
import { ADDRESS, Chance, madeSchema, madeValue } from './random-schemas.js';
import { modelOfSchema, withEachShape } from './suite.js';

const SEEDS = [11, 1219, 2000003, 20261219, 777767777];
const SCHEMAS = 400;
const VALUES = 12;
const DIALECT = 'https://json-schema.org/draft/2020-12/schema';

/** Nothing, where what was thrown says that a schema refers to itself without end. */
function withoutEnd(thrown: unknown): undefined {
  if (!(thrown instanceof RangeError)) {
    throw thrown;
  }
  return undefined;
}

function ending(ask: () => boolean): boolean | undefined {
  try {
    return ask();
  } catch (thrown: unknown) {
    return withoutEnd(thrown);
  }
}

/** Ajv's check of a schema, or nothing where a reference it cannot follow stops it. */
function byAjv(schema: JsonObject): ((value: JsonValue) => boolean) | undefined {
  try {
    const check = new Ajv2020({ strict: false, logger: false }).compile(schema);
    return (value) => check(value);
  } catch (thrown: unknown) {
    if (!(thrown instanceof Error)) {
      throw thrown;
    }
    return undefined;
  }
}

function accepts(model: Model, value: JsonValue): boolean | undefined {
  return ending(() => asStated(model, { present: true, value }).accepted);
}

/** Hyperjump's answer. Each schema it is given needs an address that no other has had. */
async function byHyperjump(
  schema: JsonObject,
  value: JsonValue,
  address: string,
): Promise<boolean | undefined> {
  registerSchema({ ...schema, $id: address }, address, DIALECT);
  try {
    return (await validate(address, value)).valid;
  } catch (thrown: unknown) {
    return withoutEnd(thrown);
  }
}

interface Difference {
  readonly schema: JsonObject;
  readonly value: JsonValue;
  readonly model: boolean;
}

interface Run {
  accepted: number;
  refused: number;
  /** Where the canonical form answers otherwise than the model. */
  readonly changed: Difference[];
  /** Where Ajv does. */
  readonly apart: Difference[];
}

function askEach(chance: Chance, run: Run): void {
  const schema = madeSchema(chance);
  const check = byAjv(schema);
  const model = modelOfSchema(schema);
  const inOneForm = withEachShape(model, canonical);
  for (const value of chance.list(VALUES, VALUES, () => madeValue(chance))) {
    const answer = accepts(model, value);
    const inForm = accepts(inOneForm, value);
    const ajv = check && ending(() => check(value));
    if (answer === undefined || inForm === undefined || ajv === undefined) {
      continue;
    }
    run[answer ? 'accepted' : 'refused'] += 1;
    if (inForm !== answer) {
      run.changed.push({ schema, value, model: answer });
    }
    if (ajv !== answer) {
      run.apart.push({ schema, value, model: answer });
    }
  }
}

describe('a schema made by chance is answered as a judge outside Castr answers it', () => {
  it.each(SEEDS)('from the seed %i', async (seed) => {
    const chance = new Chance(seed);
    const run: Run = { accepted: 0, refused: 0, changed: [], apart: [] };
    for (let made = 0; made < SCHEMAS; made += 1) {
      askEach(chance, run);
    }
    const wrong: Difference[] = [];
    for (const [index, { schema, value, model }] of run.apart.entries()) {
      const address = new URL(`/${String(seed)}/${String(index)}/r`, ADDRESS).href;
      const judged = await byHyperjump(schema, value, address);
      if (judged !== undefined && judged !== model) {
        wrong.push({ schema, value, model });
      }
    }

    expect(wrong.slice(0, 2)).toEqual([]);
    expect(run.changed.slice(0, 2)).toEqual([]);
    expect(run.accepted).toBeGreaterThan(SCHEMAS);
    expect(run.refused).toBeGreaterThan(SCHEMAS);
  });
});
