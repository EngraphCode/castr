/**
 * A raw schema of JSON Schema Draft 2020-12 as a value of the model, for the official tests and
 * the schemas made by chance. Each keyword is read once, by the text of the specification.
 *
 * It is a converter for tests, and not Castr's reader: it refuses nothing by name and keeps no
 * place. It reads a schema that `JSON.parse` has read, so a number is the double nearest to its
 * text, and it does not read `$vocabulary`, nor the keywords of older drafts.
 */

import { isDeepStrictEqual } from 'node:util';

import type { JsonValue } from '../../refusals/judge.js';

import { ANY, EVERY, NONE, inResource, object, ofObjects, pattern } from '../build.js';
import { constantOf } from '../exact.js';
import type {
  ArrayPart,
  ByKind,
  DefinitionId,
  Field,
  Model,
  NumberPart,
  ObjectPart,
  Shape,
  StringPart,
} from '../model.js';
import { atLeastOne, ofKinds, saying } from '../shapes.js';
import type { Saying } from '../shapes.js';

import {
  countIn,
  entriesIn,
  isObject,
  listIn,
  numberIn,
  own,
  rangeIn,
  textIn,
  textsOf,
} from './members.js';
import type { JsonObject } from './members.js';
import type { Resources, Spot } from './resources.js';

/**
 * The formats JSON Schema itself defines (Validation 7.3). Each decides, as Castr has it whatever
 * a schema's source makes of it (SPEC-P-3). Any other name says nothing here and is left out.
 */
const FORMATS = [
  'date',
  'date-time',
  'duration',
  'email',
  'hostname',
  'idn-email',
  'idn-hostname',
  'ipv4',
  'ipv6',
  'iri',
  'iri-reference',
  'json-pointer',
  'regex',
  'relative-json-pointer',
  'time',
  'uri',
  'uri-reference',
  'uri-template',
  'uuid',
] as const;

function idOf({ resource, steps }: Spot): DefinitionId {
  return steps.length === 0
    ? inResource(resource)
    : inResource(resource, { step: 'data', path: steps });
}

/** An object that has a key. It is a test, so a value that is no object fails it. */
function having(name: string): Shape {
  return object({ required: new Set([name]) });
}

function valuesOf(schema: JsonObject): readonly Shape[] {
  const stated = own(schema, 'const');
  const listed = listIn(schema, 'enum');
  const values = listed && atLeastOne(listed.map(constantOf));
  return [
    ...(stated === undefined ? [] : [{ kind: 'values', values: [constantOf(stated)] } as const]),
    ...(listed === undefined ? [] : [values ? ({ kind: 'values', values } as const) : NONE]),
  ];
}

/** The parts that hold what is said of numbers: a second where a side is bounded twice. */
function numberParts(schema: JsonObject, whole: boolean): readonly NumberPart[] {
  const multipleOf = numberIn(schema, 'multipleOf');
  const least = numberIn(schema, 'minimum');
  const most = numberIn(schema, 'maximum');
  const above = numberIn(schema, 'exclusiveMinimum');
  const below = numberIn(schema, 'exclusiveMaximum');
  const parts: readonly NumberPart[] = [
    {
      ...(whole && { whole }),
      ...(multipleOf && { multipleOf }),
      ...(least && { least: { value: least, exclusive: false } }),
      ...(most && { most: { value: most, exclusive: false } }),
    },
    {
      ...(above && { least: { value: above, exclusive: true } }),
      ...(below && { most: { value: below, exclusive: true } }),
    },
  ];
  return parts.filter((part) => Object.keys(part).length > 0);
}

function stringPart(schema: JsonObject): StringPart | 'any' {
  const length = rangeIn(schema, 'minLength', 'maxLength');
  const source = textIn(schema, 'pattern');
  const stated = textIn(schema, 'format');
  const name = FORMATS.find((format) => format === stated);
  const part: StringPart = {
    ...(length && { length }),
    ...(source !== undefined && { patterns: [pattern(source)] }),
    ...(name && { format: { name, whose: 'shared' } }),
  };
  return Object.keys(part).length === 0 ? 'any' : part;
}

function saidOf(schema: JsonObject): Saying['said'] {
  const title = textIn(schema, 'title');
  const description = textIn(schema, 'description');
  const note = textIn(schema, '$comment');
  const supplied = own(schema, 'default');
  return {
    ...(title !== undefined && { title }),
    ...(description !== undefined && { description }),
    ...(note !== undefined && { note }),
    ...(supplied !== undefined && { default: constantOf(supplied) }),
  };
}

class Conversion {
  readonly #resources: Resources;
  /** Each spot a reference has led to, in the order they were met. */
  readonly #wanted: Spot[] = [];

  constructor(resources: Resources) {
    this.#resources = resources;
  }

  model(address: string): Model {
    const entry = this.#resources.find(address).spot;
    this.#want(entry);
    const definitions: Model['definitions'][number][] = [];
    const entered = new Set<string>();
    // The list grows while it is read: each schema may refer to more of them.
    for (const spot of this.#wanted) {
      const shape = this.#shape(this.#resources.at(spot), spot.resource);
      definitions.push({ id: idOf(spot), aliases: [], shape });
      entered.add(spot.resource);
      for (const steps of this.#resources.dynamicAnchorsOf(spot.resource).values()) {
        this.#want({ resource: spot.resource, steps });
      }
    }
    return {
      entry: idOf(entry),
      definitions,
      resources: [...entered].map((resource) => ({
        id: inResource(resource).resource,
        dynamicAnchors: new Map(
          [...this.#resources.dynamicAnchorsOf(resource)].map(([name, steps]) => [
            name,
            idOf({ resource, steps }),
          ]),
        ),
      })),
      record: { written: [], places: [], closed: [], ignored: [] },
    };
  }

  #want(spot: Spot): Extract<Shape, { readonly kind: 'reference' }> {
    if (!this.#wanted.some((already) => isDeepStrictEqual(already, spot))) {
      this.#wanted.push(spot);
    }
    return {
      kind: 'reference',
      edge: { target: { state: 'resolved', to: idOf(spot) } },
    };
  }

  /** A schema inside another. One that is a resource of its own is entered as a reference is. */
  #inner(schema: JsonValue, base: string): Shape {
    const address = this.#resources.ownAddress(schema, base);
    return address === undefined
      ? this.#shape(schema, base)
      : this.#want({ resource: address, steps: [] });
  }

  #innerIn(schema: JsonObject, key: string, base: string): Shape | undefined {
    const inner = own(schema, key);
    return inner === undefined ? undefined : this.#inner(inner, base);
  }

  #shape(schema: JsonValue, base: string): Shape {
    if (typeof schema === 'boolean') {
      return schema ? EVERY : NONE;
    }
    if (!isObject(schema)) {
      throw new TypeError('a schema is an object or a boolean');
    }
    const shapes = atLeastOne(
      [
        ...this.#kinds(schema, base),
        ...valuesOf(schema),
        ...this.#choices(schema, base),
        ...this.#conditions(schema, base),
        ...this.#references(schema, base),
      ].filter((shape) => shape.kind !== 'every'),
    );
    const [only, another] = shapes ?? [EVERY];
    const all: Shape =
      shapes === undefined || another === undefined ? only : { kind: 'all', of: shapes };
    return saying(saidOf(schema), this.#restOf(schema, base, all));
  }

  #restOf(schema: JsonObject, base: string, over: Shape): Shape {
    const keys = this.#innerIn(schema, 'unevaluatedProperties', base);
    const items = this.#innerIn(schema, 'unevaluatedItems', base);
    return keys === undefined && items === undefined
      ? over
      : { kind: 'rest-of', over, ...(keys && { keys }), ...(items && { items }) };
  }

  /** What is said of each kind of value, by `type` and by the keywords that are for one kind. */
  #kinds(schema: JsonObject, base: string): readonly Shape[] {
    const type = own(schema, 'type');
    const types = type === undefined ? undefined : textsOf(type, 'type');
    const isInteger = types?.includes('integer') === true && !types.includes('number');
    const [number, more] = numberParts(schema, isInteger);
    const kinds: Required<ByKind> = {
      null: 'any',
      boolean: 'any',
      number: number ?? 'any',
      string: stringPart(schema),
      array: this.#array(schema, base),
      object: this.#object(schema, base),
    };
    if (types === undefined && Object.values(kinds).every((part) => part === 'any')) {
      return [];
    }
    const named = types?.map((name) => (name === 'integer' ? 'number' : name));
    const kept: ByKind = Object.fromEntries(
      Object.entries(kinds).filter(([kind]) => named === undefined || named.includes(kind)),
    );
    return [ofKinds(kept), ...(more ? [ofKinds({ ...ANY, number: more })] : [])];
  }

  #array(schema: JsonObject, base: string): ArrayPart | 'any' {
    const after = this.#innerIn(schema, 'items', base);
    const positions = listIn(schema, 'prefixItems')?.map((inner) => this.#inner(inner, base));
    const contains = this.#innerIn(schema, 'contains', base);
    const most = countIn(schema, 'maxContains');
    const length = rangeIn(schema, 'minItems', 'maxItems');
    const stated = {
      ...(after && { after }),
      ...(positions && { positions }),
      ...(contains && {
        contains: {
          shape: contains,
          least: countIn(schema, 'minContains') ?? 1n,
          ...(most !== undefined && { most }),
        },
      }),
      ...(length && { length }),
      ...(own(schema, 'uniqueItems') === true && { distinct: true as const }),
    };
    return Object.keys(stated).length === 0 ? 'any' : { after: 'unstated', ...stated };
  }

  #object(schema: JsonObject, base: string): ObjectPart | 'any' {
    const required = new Set(textsOf(own(schema, 'required'), 'required'));
    const fields = new Map<string, Field>();
    for (const [name, inner] of entriesIn(schema, 'properties')) {
      const presence = required.delete(name) ? 'required' : 'optional';
      fields.set(name, { presence, shape: this.#inner(inner, base) });
    }
    const patterns = entriesIn(schema, 'patternProperties').map(([source, inner]) => ({
      pattern: pattern(source),
      shape: this.#inner(inner, base),
    }));
    const rest = this.#innerIn(schema, 'additionalProperties', base);
    const names = this.#innerIn(schema, 'propertyNames', base);
    const count = rangeIn(schema, 'minProperties', 'maxProperties');
    const stated = {
      ...(fields.size > 0 && { fields }),
      ...(required.size > 0 && { required }),
      ...(patterns.length > 0 && { patterns }),
      ...(rest && { rest }),
      ...(names && { names }),
      ...(count && { count }),
    };
    return Object.keys(stated).length === 0 ? 'any' : { rest: 'unstated', ...stated };
  }

  #choices(schema: JsonObject, base: string): readonly Shape[] {
    const kinds = [
      ['allOf', 'all'],
      ['anyOf', 'some'],
      ['oneOf', 'one'],
    ] as const;
    const not = this.#innerIn(schema, 'not', base);
    return [
      ...kinds.flatMap(([key, kind]): readonly Shape[] => {
        const of = atLeastOne((listIn(schema, key) ?? []).map((inner) => this.#inner(inner, base)));
        return of === undefined ? [] : [{ kind, of }];
      }),
      ...(not === undefined ? [] : [{ kind: 'not', of: not } as const]),
    ];
  }

  #conditions(schema: JsonObject, base: string): readonly Shape[] {
    const test = this.#innerIn(schema, 'if', base);
    const then = this.#innerIn(schema, 'then', base);
    const otherwise = this.#innerIn(schema, 'else', base);
    return [
      ...(test === undefined
        ? []
        : [
            { kind: 'when', test, ...(then && { then }), ...(otherwise && { otherwise }) } as const,
          ]),
      ...entriesIn(schema, 'dependentSchemas').map(
        ([name, inner]) =>
          ({ kind: 'when', test: having(name), then: this.#inner(inner, base) }) as const,
      ),
      ...entriesIn(schema, 'dependentRequired').map(
        ([name, names]) =>
          ({
            kind: 'when',
            test: having(name),
            then: ofObjects({ required: new Set(textsOf(names, 'dependentRequired')) }),
          }) as const,
      ),
    ];
  }

  #references(schema: JsonObject, base: string): readonly Shape[] {
    const reference = textIn(schema, '$ref');
    const inScope = textIn(schema, '$dynamicRef');
    const shapes: Shape[] = [];
    if (reference !== undefined) {
      shapes.push(this.#want(this.#resources.find(reference, base).spot));
    }
    if (inScope !== undefined) {
      const { spot, dynamic } = this.#resources.find(inScope, base);
      const to = this.#want(spot);
      shapes.push(
        dynamic === undefined ? to : { kind: 'reference-in-scope', anchor: dynamic, edge: to.edge },
      );
    }
    return shapes;
  }
}

/** The schema given at an address, as a model that holds all it refers to. */
export function modelOf(resources: Resources, address: string): Model {
  return new Conversion(resources).model(address);
}
