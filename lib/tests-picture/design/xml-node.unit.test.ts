/**
 * How a value is written as XML: schemas of the documents `complete-fields-3.1.yaml`,
 * `petstore.yaml` and `phase-b-native-3.2.yaml`, as values, and what their canonical form is.
 */

import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';

import { EVERY, ROOT, STRING, all, array, fields, model, named, at, object, ref } from './build.js';
import { NOTHING } from './build-boundary.js';
import { canonical } from './canonical.js';
import { constantOf } from './exact.js';
import { asStated } from './evaluate.js';
import type { Bare, Shape } from './model.js';
import { writeSchema } from './slice/write/json-schema/schema.js';

type AsXml = NonNullable<Extract<Shape, { readonly kind: 'said' }>['said']['asXml']>;

function xml(node: AsXml['node'], of: Bare): Shape {
  return { kind: 'said', said: { asXml: { node, extensions: NOTHING } }, of };
}

const element = (name?: string): AsXml['node'] => ({
  kind: 'element',
  named: name === undefined ? {} : { name },
});
const NO_NODE: AsXml['node'] = { kind: 'none' };
const REFERENCE = ref(at(named('Documentation')));
const LIST = array({ after: STRING });

/** OpenAPI 3.1: `attribute: true` on `name`, and `wrapped: true` on `tags`. */
const PET: Shape = {
  kind: 'said',
  said: {
    asXml: {
      node: {
        kind: 'element',
        named: { name: 'Pet', namespace: 'http://example.com/pet', prefix: 'pet' },
      },
      extensions: NOTHING,
    },
  },
  of: object({
    fields: fields({
      name: xml({ kind: 'attribute', named: {} }, STRING),
      tags: xml(element('tags'), LIST),
    }),
  }),
};

/** OpenAPI 3.2: `nodeType` is `attribute` on `id`, and `text` on `payload`. */
const DEVICE_TOKEN: Shape = xml(
  element('deviceToken'),
  object({
    fields: fields(
      {
        id: xml({ kind: 'attribute', named: {} }, STRING),
        payload: xml({ kind: 'text' }, STRING),
      },
      ['id', 'payload'],
    ),
  }),
);

/** OpenAPI 3.1: a wrapped list, each of whose items has a name of its own. */
const PHOTOS: Shape = xml(element(), array({ after: xml(element('photoUrl'), STRING) }));

describe('how a value is written as XML', () => {
  it.each(Object.entries({ PET, DEVICE_TOKEN, PHOTOS }))(
    'is what it was in the canonical form of %s',
    (_name, shape) => {
      expect(canonical(shape)).toEqual(shape);
    },
  );

  it('is nothing said where it is what the text gives a schema that says nothing', () => {
    expect(canonical(xml(element(), STRING))).toEqual(STRING);
    expect(canonical(xml(NO_NODE, LIST))).toEqual(LIST);
    expect(canonical(xml(NO_NODE, REFERENCE))).toEqual(REFERENCE);
  });

  it.each([
    ['an element round a list', xml(element(), LIST)],
    ['an element round what a reference leads to', xml(element(), REFERENCE)],
    ['no node for an object', xml(NO_NODE, object({}))],
    ['an element with a name', xml(element('animal'), STRING)],
  ])('is kept where it is anything else: %s', (_name, shape) => {
    expect(canonical(shape)).toEqual(shape);
  });

  it('keeps a field no format defines, on a node that is the one the text gives', () => {
    const shape: Shape = {
      kind: 'said',
      said: { asXml: { node: element(), extensions: new Map([['x-order', constantOf(1)]]) } },
      of: STRING,
    };

    expect(canonical(shape)).toEqual(shape);
  });

  it('stays with the branch it is said of, and is not moved to the composition', () => {
    const branch = xml(element('inner'), STRING);
    const one: Shape = { kind: 'one', of: [branch] };

    expect(canonical(all(branch))).toEqual(all(branch));
    expect(canonical(all(branch, EVERY))).toEqual(all(branch));
    expect(canonical(one)).toEqual(one);
    const titled: Shape = { kind: 'said', said: { title: 'outer' }, of: all(branch) };
    expect(canonical(titled)).toEqual(titled);
  });

  it('is kept as it is where two things of one name are said round one shape', () => {
    const inner: Shape = { kind: 'said', said: { title: 'inner' }, of: REFERENCE };
    const round = (node: AsXml['node']): Shape => ({
      kind: 'said',
      said: { title: 'outer', asXml: { node, extensions: NOTHING } },
      of: all(inner),
    });
    const unsaid: Shape = { kind: 'said', said: { title: 'outer' }, of: all(inner) };

    expect(canonical(unsaid)).toEqual(unsaid);
    expect(canonical(round(NO_NODE))).toEqual(unsaid);
    expect(canonical(round(element()))).toEqual(round(element()));
    const twice = (said: AsXml['node']): Shape => ({
      kind: 'said',
      said: { asXml: { node: said, extensions: NOTHING } },
      of: all(unsaid),
    });
    expect(canonical(twice(NO_NODE))).toEqual(unsaid);
    expect(canonical(twice(element()))).toEqual(round(element()));
  });

  it.each([{ id: 'a', payload: 'b' }, { id: 'a' }, { id: 1, payload: 'b' }, 'a'])(
    'changes no answer: %j, by Ajv on the raw schema',
    (value) => {
      const validate = new Ajv2020({ strict: false }).compile({
        type: 'object',
        required: ['id', 'payload'],
        xml: { name: 'deviceToken', nodeType: 'element' },
        properties: {
          id: { type: 'string', xml: { nodeType: 'attribute' } },
          payload: { type: 'string', xml: { nodeType: 'text' } },
        },
      });

      expect(asStated(model(DEVICE_TOKEN), { present: true, value }).accepted).toBe(
        validate(value),
      );
    },
  );

  it('is refused where it stands by a writer that has not built it', () => {
    const written = writeSchema(
      DEVICE_TOKEN,
      { definition: ROOT, steps: [] },
      {
        target: 'openapi-3.1',
        look: () => undefined,
        refer: () => {
          throw new Error('there is no reference here');
        },
      },
    );

    expect(written).toMatchObject({
      ok: false,
      error: [
        { kind: 'NOT-YET-BUILT', why: { because: 'asXml' }, at: { steps: [] } },
        { kind: 'NOT-YET-BUILT', why: { because: 'asXml' }, at: { steps: [{ name: 'id' }] } },
        { kind: 'NOT-YET-BUILT', why: { because: 'asXml' }, at: { steps: [{ name: 'payload' }] } },
      ],
    });
  });
});
