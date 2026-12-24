/**
 * A judge outside Castr: what values a raw JSON Schema accepts, and values to try it on.
 *
 * It reads the schema as JSON, closes each object that states no unknown-key policy
 * (SPEC-P-1), and asks Ajv. Its worth is its independence (SPEC-G-4), so it imports
 * neither the model, nor a reader, nor a writer. It knows the forms Oak's document uses
 * and throws on any other, because a guess here would pass for a proof.
 */

import { isDeepStrictEqual } from 'node:util';

import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

type Json = null | boolean | number | string | readonly Json[] | JsonObject;
interface JsonObject {
  readonly [key: string]: Json;
}

/** A value, and whether the closed schema accepts it. */
interface Sample {
  readonly value: unknown;
  readonly accepted: boolean;
}

/** What the closed schema decides, for any value and for the samples made from it. */
export interface Judge {
  readonly accepts: (value: unknown) => boolean;
  /** Throws where none is accepted or none is refused: agreement would then prove nothing. */
  readonly samples: readonly Sample[];
}

/** Closes a raw schema. `components` is the document's raw `components.schemas`. */
type Close = (schema: unknown, components: unknown) => unknown;

//#region JSON

function isObject(value: Json): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function json(value: unknown): Json {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item: unknown) => json(item));
  }
  if (typeof value === 'object') {
    return mapped(value, json);
  }
  throw new Error(`the judge reads JSON only, and was given ${typeof value}`);
}

function mapped(value: object, change: (member: unknown) => Json): JsonObject {
  return Object.fromEntries(
    Object.entries(value).map(([key, member]: [string, unknown]) => [key, change(member)]),
  );
}

function object(value: Json | undefined, what: string): JsonObject {
  if (value === undefined || !isObject(value)) {
    throw new Error(`the judge expects ${what} to be an object`);
  }
  return value;
}

function list(value: Json | undefined, what: string): readonly Json[] {
  if (!Array.isArray(value)) {
    throw new Error(`the judge expects ${what} to be a list`);
  }
  return value;
}

//#endregion
//#region the forms

const ANNOTATIONS = ['title', 'description', 'example', 'default'];
const POLICIES = ['additionalProperties', 'unevaluatedProperties'];
const KEYWORDS_OF = new Map<Json, readonly string[]>([
  ['object', ['properties', 'required', 'propertyNames', ...POLICIES]],
  ['array', ['items', 'minItems']],
  ['string', ['format']],
  ['number', ['maximum']],
  ['boolean', []],
  ['null', []],
]);

type Form =
  | { readonly kind: 'reference'; readonly to: string }
  | {
      readonly kind: 'choice';
      readonly word: 'anyOf' | 'oneOf';
      readonly branches: readonly Json[];
      readonly schema: JsonObject;
    }
  | { readonly kind: 'typed'; readonly types: readonly Json[]; readonly schema: JsonObject };

function allowOnly(schema: JsonObject, keywords: readonly string[]): void {
  for (const keyword of Object.keys(schema)) {
    if (!keywords.includes(keyword) && !ANNOTATIONS.includes(keyword)) {
      throw new Error(`the judge does not know \`${keyword}\` here`);
    }
  }
}

function choiceOf(schema: JsonObject, word: 'anyOf' | 'oneOf'): Form {
  allowOnly(schema, [word, 'type', 'unevaluatedProperties']);
  if ('type' in schema && schema['type'] !== 'object') {
    throw new Error(`the judge knows only \`type: object\` beside \`${word}\``);
  }
  return { kind: 'choice', word, branches: list(schema[word], word), schema };
}

function typedOf(schema: JsonObject): Form {
  const type = schema['type'];
  if (type === undefined) {
    allowOnly(schema, ['const', 'enum']);
  }
  const types = typeof type === 'string' ? [type] : list(type, '`type`');
  const keywords = types.flatMap((name) => {
    const own = KEYWORDS_OF.get(name);
    if (own === undefined) {
      throw new Error(`the judge does not know the type ${JSON.stringify(name)}`);
    }
    return own;
  });
  allowOnly(schema, ['type', 'const', 'enum', ...keywords]);
  return { kind: 'typed', types, schema };
}

function formOf(value: Json): Form {
  const schema = object(value, 'a schema');
  const to = schema['$ref'];
  if (typeof to === 'string') {
    allowOnly(schema, ['$ref']);
    return { kind: 'reference', to };
  }
  if ('anyOf' in schema) {
    return choiceOf(schema, 'anyOf');
  }
  return 'oneOf' in schema ? choiceOf(schema, 'oneOf') : typedOf(schema);
}

//#endregion
//#region Ajv

type Compile = (schema: JsonObject) => (value: unknown) => boolean;
type Target = (reference: string) => Json;

function newAjv(): { readonly ajv: Ajv2020; readonly compile: Compile } {
  // Ajv passes over a `format` it has no checker for, and says so in a warning. A schema
  // read that way is not judged.
  const warnings: string[] = [];
  const note = (...parts: readonly unknown[]): void => {
    warnings.push(parts.map(String).join(' '));
  };
  const ajv = new Ajv2020({
    strict: false,
    validateFormats: true,
    ownProperties: true,
    coerceTypes: false,
    useDefaults: false,
    removeAdditional: false,
    logger: { log: note, warn: note, error: note },
  });
  addFormats.default(ajv);
  const compile: Compile = (schema) => {
    const validate = ajv.compile(schema);
    const [warning] = warnings;
    if (warning !== undefined) {
      throw new Error(`Ajv does not check this schema whole: ${warning}`);
    }
    return (value) => validate(value);
  };
  return { ajv, compile };
}

/** The raw component a reference names. Ajv reads the pointer, so Castr's parser is not used. */
function targetIn(components: JsonObject): Target {
  const { ajv } = newAjv();
  ajv.addSchema({ components: { schemas: components } }, '');
  return (reference) => {
    const found = ajv.getSchema(reference);
    if (found === undefined) {
      throw new Error(`the judge finds nothing at ${reference}`);
    }
    return json(found.schema);
  };
}

//#endregion
//#region closing

/** Whether a schema's own `const` or `enum` names the whole value, every key included. */
function statesWhole(schema: JsonObject): boolean {
  return 'const' in schema || 'enum' in schema;
}

function statesPolicy(schema: JsonObject): boolean {
  return POLICIES.some((policy) => policy in schema);
}

/** Whether a schema, or a branch of it, describes an object and states no policy for it. */
function leavesKeysUnstated(value: Json, target: Target, inChoice: boolean): boolean {
  const form = formOf(value);
  switch (form.kind) {
    case 'reference':
      // A component is closed where it stands. Inside a choice that would close a branch.
      if (inChoice && leavesKeysUnstated(target(form.to), target, true)) {
        throw new Error(`the judge cannot close a choice of ${form.to}, which states no policy`);
      }
      return false;
    case 'choice': {
      const unstated = form.branches.filter((branch) => leavesKeysUnstated(branch, target, true));
      const described = 'type' in form.schema || unstated.length > 0;
      return described && !('unevaluatedProperties' in form.schema);
    }
    case 'typed':
      return (
        form.types.includes('object') && !statesPolicy(form.schema) && !statesWhole(form.schema)
      );
  }
}

/** Closes the places inside a schema, and not the schema itself. */
function closeInside(value: Json, target: Target): JsonObject {
  const form = formOf(value);
  if (form.kind === 'reference') {
    return object(value, 'a schema');
  }
  if (form.kind === 'choice') {
    const branches = form.branches.map((branch) => closeInside(branch, target));
    return { ...form.schema, [form.word]: branches };
  }
  if (statesWhole(form.schema)) {
    // The stated value decides every key. `additionalProperties: true` refuses nothing, and
    // tells a closure around a choice that this branch has accounted for the keys.
    return statesPolicy(form.schema) || !form.types.includes('object')
      ? form.schema
      : { ...form.schema, additionalProperties: true };
  }
  const { properties } = form.schema;
  const closed = Object.entries(form.schema).filter(
    ([keyword, member]) => ['items', ...POLICIES].includes(keyword) && typeof member !== 'boolean',
  );
  return {
    ...form.schema,
    ...(properties === undefined
      ? {}
      : {
          properties: mapped(object(properties, '`properties`'), (at) => closeAt(json(at), target)),
        }),
    ...Object.fromEntries(closed.map(([keyword, member]) => [keyword, closeAt(member, target)])),
  };
}

function closeAt(value: Json, target: Target): JsonObject {
  const closed = closeInside(value, target);
  return leavesKeysUnstated(value, target, false)
    ? { ...closed, unevaluatedProperties: false }
    : closed;
}

/**
 * A copy of a raw schema in which no object leaves its unknown-key policy unstated.
 *
 * Closing adds "no key that nothing names" to what the schema already decides, once, at
 * the outermost schema for each place in a value. The branches of a choice are not closed
 * themselves: the schema that holds the choice is. A schema whose own `const` or `enum`
 * states the whole value already names every key, so nothing in it is closed.
 */
export function closeUnstated(schema: unknown, components: unknown): JsonObject {
  return closeAt(json(schema), targetIn(object(json(components), '`components`')));
}

//#endregion
//#region sampling

/** Values for one schema: one it accepts, to build larger values on, and others to try. */
interface Values {
  readonly good: Json;
  readonly others: readonly Json[];
}

interface Sampler {
  readonly target: Target;
  /** What Ajv decides for a part of the schema, closed. */
  readonly decide: (schema: Json) => (value: unknown) => boolean;
  /** The references being followed, so that a cycle is refused and not walked for ever. */
  readonly entered: readonly string[];
}

/** A value of every type; the two strings are what a coercing validator would let through. */
const ANY_TYPE: readonly Json[] = [null, 7, 'zz', '7', 'true', true, [], {}];

/** A key no schema in hand names. */
const UNNAMED = 'unnamed';

/**
 * Texts that a free string accepts, each of which some change to a text would alter or
 * refuse: its case, the spaces around it, its length, and the characters it is made of. The
 * last has a letter and its accent apart, which normalising joins, and a character outside
 * the first 65,536, which is two units of a JavaScript string.
 */
export const FREE_TEXTS: readonly string[] = [
  'Mixed Case',
  ' spaces around ',
  'long '.repeat(1000),
  'e\u0301 \u{1F600}',
];

function without(value: JsonObject, key: string): JsonObject {
  return Object.fromEntries(Object.entries(value).filter(([name]) => name !== key));
}

/** The schema an unnamed key's value must satisfy, where the object states one. */
function restOf(schema: JsonObject): Json | undefined {
  return POLICIES.map((policy) => schema[policy]).find(
    (policy) => policy !== undefined && typeof policy !== 'boolean',
  );
}

/** What `propertyNames` may be and refuse no name, for each is a string. */
const ANY_NAME: readonly unknown[] = [undefined, true, {}, { type: 'string' }];

function objectValues(sampler: Sampler, schema: JsonObject): Values {
  const { properties = {}, required = [], propertyNames } = schema;
  if (!ANY_NAME.some((schema) => isDeepStrictEqual(propertyNames, schema))) {
    throw new Error('the judge knows only `propertyNames` that refuse no name');
  }
  const fields = Object.entries(object(properties, '`properties`')).map(
    ([key, field]) => [key, valuesOf(sampler, field)] as const,
  );
  if (fields.some(([key]) => key === '__proto__')) {
    throw new Error('the judge makes no value with a key named `__proto__` (SPEC-P-7)');
  }
  const needed = list(required, '`required`');
  const rest = restOf(schema);
  const extras = rest === undefined ? undefined : valuesOf(sampler, rest);
  const good = Object.fromEntries(fields.map(([key, { good: value }]) => [key, value]));
  return {
    good,
    others: [
      Object.fromEntries(Object.entries(good).filter(([key]) => needed.includes(key))),
      ...fields.map(([key]) => without(good, key)),
      ...fields.flatMap(([key, { others }]) => others.map((value) => ({ ...good, [key]: value }))),
      ...(extras === undefined ? [1] : [extras.good, ...extras.others]).map((value) => ({
        ...good,
        [UNNAMED]: value,
      })),
    ],
  };
}

function arrayValues(sampler: Sampler, schema: JsonObject): Values {
  const { items, minItems = 0 } = schema;
  if (items === undefined || typeof minItems !== 'number') {
    throw new Error('the judge knows only arrays with `items` and a numeric `minItems`');
  }
  const { good, others } = valuesOf(sampler, items);
  const length = Math.max(1, minItems);
  const goods = (count: number): readonly Json[] => Array.from({ length: count }, () => good);
  return {
    good: goods(length),
    others: [
      goods(length - 1),
      goods(length + 1),
      ...others.flatMap((value) => [
        [value, ...goods(length - 1)],
        [...goods(length), value],
      ]),
    ],
  };
}

function stringValues(schema: JsonObject): Values {
  const { format } = schema;
  if (format === undefined) {
    return { good: 's', others: ['', ...FREE_TEXTS] };
  }
  if (format !== 'uri') {
    throw new Error(`the judge does not know the format ${JSON.stringify(format)}`);
  }
  return {
    good: 'https://example.org/a?b=c',
    others: ['not a uri', 'https://example.org/Mixed/Case', 'urn:isbn:0451450523'],
  };
}

/** A text's value where it is also the JSON of another type, as `'7'` is of a number. */
function asAnotherType(text: string): readonly Json[] {
  try {
    const value = json(JSON.parse(text));
    return typeof value === 'string' ? [] : [value];
  } catch {
    return [];
  }
}

/**
 * Values close to a stated one, for what would accept a little more than it: the text in
 * another case, with one character more, and as another type. A list of one text is that
 * text to a validator that coerces.
 */
function nearMisses(stated: Json): readonly Json[] {
  if (typeof stated !== 'string') {
    return [JSON.stringify(stated)];
  }
  const upper = stated.toUpperCase();
  return [
    upper === stated ? stated.toLowerCase() : upper,
    `${stated}x`,
    [stated],
    ...asAnotherType(stated),
  ];
}

function numberValues(schema: JsonObject): Values {
  const { maximum } = schema;
  if (maximum === undefined) {
    return { good: 1, others: [-2.5, 0] };
  }
  if (typeof maximum !== 'number') {
    throw new Error('the judge knows only a numeric `maximum`');
  }
  return { good: maximum, others: [maximum + 1, maximum - 1, -2.5] };
}

function valuesOfType(sampler: Sampler, type: Json, schema: JsonObject): Values {
  switch (type) {
    case 'object':
      return objectValues(sampler, schema);
    case 'array':
      return arrayValues(sampler, schema);
    case 'string':
      return stringValues(schema);
    case 'number':
      return numberValues(schema);
    case 'boolean':
      return { good: true, others: [false] };
    case 'null':
      return { good: null, others: [] };
    default:
      throw new Error(`the judge does not know the type ${JSON.stringify(type)}`);
  }
}

/** The first of several as the good one, and all the rest to try. */
function joined(several: readonly Values[]): Values {
  const [first, ...rest] = several;
  if (first === undefined) {
    throw new Error('the judge was given an empty list of types, values or branches');
  }
  return {
    good: first.good,
    others: [...first.others, ...rest.flatMap(({ good, others }) => [good, ...others])],
  };
}

function typedValues(sampler: Sampler, types: readonly Json[], schema: JsonObject): Values {
  if (statesWhole(schema)) {
    const stated = 'const' in schema ? [schema['const'] ?? null] : list(schema['enum'], '`enum`');
    return joined(stated.map((good) => ({ good, others: nearMisses(good) })));
  }
  return joined(types.map((type) => valuesOfType(sampler, type, schema)));
}

/** One value that holds the keys of two, so that branches that overlap are both met. */
function merges(goods: readonly Json[]): readonly Json[] {
  const objects = goods.filter(isObject);
  return objects.flatMap((one) =>
    objects.filter((other) => other !== one).map((other) => ({ ...one, ...other })),
  );
}

function choiceValues(sampler: Sampler, schema: Json, branches: readonly Json[]): Values {
  const each = branches.map((branch) => valuesOf(sampler, branch));
  const { good: first, others } = joined(each);
  const candidates = [first, ...others, ...merges(each.map(({ good }) => good))];
  // A value two branches of `oneOf` accept is refused, so a branch's own good value may not do.
  const good = candidates.find(sampler.decide(schema)) ?? first;
  return { good, others: candidates.filter((value) => value !== good) };
}

function valuesOf(sampler: Sampler, schema: Json): Values {
  const form = formOf(schema);
  if (form.kind === 'reference') {
    if (sampler.entered.includes(form.to)) {
      throw new Error(`the judge makes no value for ${form.to}, which contains itself`);
    }
    const entered = [...sampler.entered, form.to];
    return valuesOf({ ...sampler, entered }, sampler.target(form.to));
  }
  const { good, others } =
    form.kind === 'choice'
      ? choiceValues(sampler, schema, form.branches)
      : typedValues(sampler, form.types, form.schema);
  return { good, others: [...others, ...ANY_TYPE] };
}

//#endregion

function decided(values: Values, accepts: (value: unknown) => boolean): readonly Sample[] {
  const distinct = new Map([values.good, ...values.others].map((at) => [JSON.stringify(at), at]));
  const samples = [...distinct.values()].map((value) => ({ value, accepted: accepts(value) }));
  for (const [accepted, name] of [
    [true, 'accepted'],
    [false, 'refused'],
  ] as const) {
    if (!samples.some((sample) => sample.accepted === accepted)) {
      throw new Error(`the judge made no ${name} sample, so agreement would prove nothing`);
    }
  }
  return samples;
}

/**
 * Judges a raw schema, as Ajv decides it once closed.
 *
 * @param schema - The schema, as parsed from the source document.
 * @param components - The document's raw `components.schemas`, which references name.
 * @param close - How to close it. Only a test that breaks the closing on purpose gives one.
 */
export function judge(schema: unknown, components: unknown, close: Close = closeUnstated): Judge {
  const raw = json(schema);
  const named = object(json(components), '`components`');
  const { compile } = newAjv();
  const closed = (part: unknown): JsonObject => object(json(close(part, named)), 'a closed schema');
  const schemas = mapped(named, closed);
  const decide = (part: Json): ((value: unknown) => boolean) =>
    compile({ ...closed(part), components: { schemas } });
  const accepts = decide(raw);
  const values = valuesOf({ target: targetIn(named), decide, entered: [] }, raw);
  return {
    accepts,
    get samples() {
      return decided(values, accepts);
    },
  };
}
