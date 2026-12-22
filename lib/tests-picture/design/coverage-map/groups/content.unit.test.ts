import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, expectTypeOf, it } from 'vitest';

import type { JsonValue } from '../../../refusals/judge.js';
import {
  EVERY,
  STRING,
  all,
  at,
  fields,
  model,
  named,
  object,
  ofObjects,
  ref,
} from '../../build.js';
import { canonical } from '../../canonical.js';
import { suppliedClosures } from '../../closures.js';
import { asStated, underProfile } from '../../evaluate.js';
import { heardTogether } from '../../heard.js';
import type { MediaRange, Model, Shape } from '../../model.js';
import { faultsIn } from '../../root.js';
import type { Root } from '../../root.js';
import { saying } from '../../shapes.js';
import type { Saying } from '../../shapes.js';
import { closeObjects } from '../../slice/close.js';
import { readMediaType } from '../../slice/grammar/media-type.js';
import { owedIn } from '../kinds.js';

import { CONTENT } from './content.js';

type Content = NonNullable<Saying['said']['content']>;

function media(text: string): MediaRange {
  const read = readMediaType(text);
  if (!read.ok) {
    throw new Error(read.error.why);
  }
  return read.value;
}

function holding(content: Content, of: Shape = EVERY): Shape {
  return saying({ content }, of);
}

/** The image a response of `hey-api/3.1.x/content-binary.json` sends. */
const IMAGE_SCHEMA = { type: 'string', contentMediaType: 'image/png', contentEncoding: 'base64' };
const IMAGE = holding(
  { written: { encoding: 'base64' }, media: { type: media('image/png') } },
  STRING,
);

/** A JSON Web Token and its claims, written for this test: no document of the library has one. */
const TOKEN_SCHEMA = {
  properties: {
    token: {
      type: 'string',
      contentMediaType: 'application/jwt',
      contentSchema: { type: 'object', required: ['iss'], properties: { iss: { type: 'string' } } },
    },
    exp: { contentMediaType: 'application/json' },
  },
};
const CLAIMS = object({ fields: fields({ iss: STRING }, ['iss']) });
const TOKEN = ofObjects({
  fields: fields({
    token: holding({ media: { type: media('application/jwt'), shape: CLAIMS } }, STRING),
    exp: holding({ media: { type: media('application/json') } }),
  }),
});

function rootOf(shape: Shape, ...others: readonly (readonly [string, Shape])[]): Root {
  const none = { record: { written: [], places: [], closed: [], ignored: [], unsaid: [] } };
  const read: Model = model(
    shape,
    others.map(([name, one]) => [at(named(name)), one] as const),
  );
  return {
    ...none,
    entry: { entry: 'shape', at: read.entry },
    resources: [{ id: read.entry.resource, dynamicAnchors: new Map() }],
    definitions: {
      shape: read.definitions.map(({ id, aliases, shape: is }) => ({ id, aliases, is })),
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
    },
  };
}

describe('P8d: content', () => {
  it('owes nothing', () => {
    expect(owedIn(CONTENT)).toEqual([]);
  });
});

describe('what a string holds', () => {
  it.each<[string, object, Shape, readonly JsonValue[]]>([
    ['an image', IMAGE_SCHEMA, IMAGE, ['aGk=', 'not base64 !', 1, null]],
    [
      'a token and its claims',
      TOKEN_SCHEMA,
      TOKEN,
      [{ token: '{"iss":1}' }, { token: 'no JSON' }, { token: {} }, { exp: 1, token: '' }, 'a'],
    ],
  ])('is never asserted: %s', (_what, schema, shape, values) => {
    const judge = new Ajv2020({ strict: false }).compile(schema);

    expect(
      values.map((value) => asStated(model(shape), { present: true, value }).accepted),
    ).toEqual(values.map((value) => judge(value)));
  });

  it('is kept by canonical, and the shape of it is put in its one form', () => {
    expect(canonical(IMAGE)).toEqual(IMAGE);
    expect(canonical(TOKEN)).toEqual(TOKEN);
    expect(
      canonical(
        holding({ media: { type: media('application/json'), shape: all(all(STRING), EVERY) } }),
      ),
    ).toEqual(holding({ media: { type: media('application/json'), shape: STRING } }));
  });

  it('is said of one schema at a time: an encoding is joined to no other media type', () => {
    const encoded: Content = { written: { encoding: 'base64' } };
    const typed: Content = { media: { type: media('image/png') } };
    const read = holding(encoded, all(holding(typed, STRING)));
    const outcome = asStated(model(read), { present: true, value: 'aGk=' });

    expect(canonical(read)).toEqual(read);
    expect(outcome.accepted && heardTogether(outcome.notes.heard).contents).toEqual([
      encoded,
      typed,
    ]);
  });

  it('is one value for one media type, however its letters are written', () => {
    expect(media('Image/PNG')).toEqual(media('image/png'));
  });
});

describe('the shape of what a string holds', () => {
  const JWT = media('application/jwt');

  it('is no place in the value, so it accounts for no key of it', () => {
    const read = model(holding({ media: { type: JWT, shape: CLAIMS } }, object({})));

    expect(underProfile(read, { iss: 'a' }).accepted).toBe(false);
    expect(suppliedClosures(read)).toHaveLength(1);
  });

  it('is closed as any other object is, at a step of its own', () => {
    const closed = closeObjects(rootOf(holding({ media: { type: JWT, shape: CLAIMS } }, STRING)));

    expect(closed.ok && closed.value.places.map(({ steps }) => steps)).toEqual([
      [{ step: 'content' }],
    ]);
  });

  it('may refer to another, which the document must hold', () => {
    const to = at(named('Claims'));
    const referring = holding({ media: { type: JWT, shape: ref(to) } }, STRING);

    expect(faultsIn(rootOf(referring))).toEqual([{ fault: 'dangling', kind: 'shape', to }]);
    expect(faultsIn(rootOf(referring, ['Claims', CLAIMS]))).toEqual([]);
  });
});

describe('content with no meaning', () => {
  it('that says neither an encoding nor a media type does not compile', () => {
    expectTypeOf<object>().not.toExtend<Content>();
    expectTypeOf<{ readonly media: { readonly type: MediaRange } }>().toExtend<Content>();
  });

  it('that has a shape and no media type does not compile', () => {
    expectTypeOf<{ readonly media: { readonly shape: Shape } }>().not.toExtend<Content>();
  });

  it('is found where a media type is a range, or has parts no text has', () => {
    const any = media('image/*');
    const broken: MediaRange = { type: 'image', subtype: '', parameters: new Map() };
    const found = (type: MediaRange): readonly string[] =>
      faultsIn(rootOf(holding({ media: { type } }))).map(({ fault }) => fault);

    expect(found(any)).toEqual(['content of a range']);
    expect(found(broken)).toEqual(['no media type']);
    expect(found(media('image/png'))).toEqual([]);
  });
});
