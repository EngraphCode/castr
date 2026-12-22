/**
 * A note and a link, said of a shape: the `Pet` of the document `complete-fields-3.1.yaml`,
 * with its link, and a note for whoever maintains it.
 */

import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';

import { ROOT, STRING, all, fields, model, object } from './build.js';
import { NOTHING } from './build-boundary.js';
import { canonical } from './canonical.js';
import { asStated } from './evaluate.js';
import { heardTogether } from './heard.js';
import type { Bare, Shape } from './model.js';
import { readSchema } from './slice/read/schema.js';
import { readText } from './slice/read/source.js';
import { writeSchema } from './slice/write/json-schema/schema.js';

const PET: Bare = object({ fields: fields({ name: STRING }, ['name']) });

const NOTED: Shape = { kind: 'said', said: { note: 'Keep in step with the shop' }, of: PET };

const LINKED: Shape = {
  kind: 'said',
  said: {
    description: 'A pet with XML serialization',
    more: {
      url: 'https://example.com/docs/pet',
      description: 'Pet schema documentation',
      extensions: NOTHING,
    },
  },
  of: PET,
};

const PLACE = { definition: ROOT, steps: [] } as const;

function read(text: string): ReturnType<typeof readSchema> {
  const source = readText(text, 'json');
  if (!source.ok) {
    throw new Error('the text is not JSON');
  }
  return readSchema(source.value, source.value);
}

function write(shape: Shape): ReturnType<typeof writeSchema> {
  return writeSchema(shape, PLACE, {
    target: 'openapi-3.1',
    look: () => undefined,
    refer: () => {
      throw new Error('there is no reference here');
    },
  });
}

describe('a note and a link', () => {
  it.each([NOTED, LINKED])('are what they were in the canonical form', (shape) => {
    expect(canonical(shape)).toEqual(shape);
    expect(canonical(all(shape))).toEqual(shape);
  });

  it('of two schemas round one shape are both kept', () => {
    const noted = (note: string, of: Bare): Shape => ({ kind: 'said', said: { note }, of });
    const linked = (url: string, of: Bare): Shape => ({
      kind: 'said',
      said: { more: { url, extensions: NOTHING } },
      of,
    });
    const notes = noted('outer', all(noted('inner', PET)));
    const links = linked('https://a.example', all(linked('https://b.example', PET)));

    expect(canonical(notes)).toEqual(notes);
    expect(canonical(links)).toEqual(links);
    expect(canonical(noted('outer', all(linked('https://b.example', PET))))).toEqual({
      kind: 'said',
      said: { note: 'outer', more: { url: 'https://b.example', extensions: NOTHING } },
      of: PET,
    });
  });

  it('are told apart in what is heard: a link is an annotation, and a note is none', () => {
    const together = (shape: Shape): ReturnType<typeof heardTogether> => {
      const outcome = asStated(model(shape), { present: true, value: { name: 'Rex' } });
      if (!outcome.accepted) {
        throw new Error('the value is refused');
      }
      return heardTogether(outcome.notes.heard);
    };

    expect(together(LINKED).links).toEqual([
      {
        url: 'https://example.com/docs/pet',
        description: 'Pet schema documentation',
        extensions: NOTHING,
      },
    ]);
    expect(together(NOTED)).toEqual(together(PET));
  });
});

describe('a note', () => {
  const RAW = {
    $comment: 'Keep in step with the shop',
    type: 'object',
    properties: { name: { type: 'string' } },
    required: ['name'],
  };

  it('is read from `$comment`, and written back to it', () => {
    const noted = read(JSON.stringify(RAW));

    expect(noted.ok && noted.value).toEqual(NOTED);
    expect(write(NOTED)).toMatchObject({ ok: true, value: { $comment: RAW.$comment } });
  });

  it('that is no string is refused where it stands', () => {
    expect(read('{"$comment":1,"type":"string"}')).toMatchObject({
      ok: false,
      error: [{ kind: 'NOT-READ', at: { steps: ['$comment'] } }],
    });
  });

  it.each([{ name: 'Rex' }, { name: 1 }, {}, 'Rex'])(
    'changes no answer: %j, by Ajv on the raw schema',
    (value) => {
      const validate = new Ajv2020().compile(RAW);

      expect(asStated(model(NOTED), { present: true, value }).accepted).toBe(validate(value));
    },
  );
});

describe('a link', () => {
  it('is refused where it stands by a writer that has not built it', () => {
    expect(write(LINKED)).toMatchObject({
      ok: false,
      error: [{ kind: 'NOT-YET-BUILT', why: { of: 'annotations', because: 'more' } }],
    });
  });
});
