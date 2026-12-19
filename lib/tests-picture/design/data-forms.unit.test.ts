import { describe, expect, it } from 'vitest';

import { NOTHING, range } from './build-boundary.js';
import { characterSetOf, formOf, valuesOf } from './data-forms.js';
import type { Example } from './types/example.js';

describe('the form content is in', () => {
  it('of links as text is that of their JSON', () => {
    expect(formOf(range('application', 'linkset'))).toEqual({
      form: 'as another',
      is: range('application', 'linkset+json'),
    });
    expect(formOf(range('application', 'linkset+json'))).toEqual({ form: 'a JSON value' });
  });

  it.each([
    ['application', 'json', 'a JSON value'],
    ['application', 'jsonl', 'JSON values in order'],
    ['text', 'event-stream', 'events'],
    ['image', 'png', 'bytes'],
  ])('of %s/%s is %s', (type, subtype, form) => {
    expect(formOf(range(type, subtype))).toEqual({ form });
  });

  it.each([
    ['text', 'json'],
    ['application', 'vnd.example'],
    ['*', '*'],
  ])('of %s/%s is not known', (type, subtype) => {
    expect(formOf(range(type, subtype))).toBeUndefined();
  });
});

describe('the character set of an example held elsewhere', () => {
  const plain = range('text', 'plain');

  it('is the one its media type states, and else UTF-8', () => {
    const latin = { ...plain, parameters: new Map([['charset', 'iso-8859-1']]) };

    expect(characterSetOf(latin)).toEqual({ name: 'iso-8859-1', from: 'the media type' });
    expect(characterSetOf(plain)).toEqual({ name: 'UTF-8', from: 'the text' });
  });

  it('is none where it is bytes', () => {
    expect(characterSetOf(range('image', 'png'))).toBeUndefined();
  });
});

describe('the text of a header in an example', () => {
  // The text of the specification's own example, `SetCookieWithContent`.
  const example: Example = {
    value: {
      given: 'serialised',
      text: 'lang=en-US; Expires=Wed, 09 Jun 2021 10:18:14 GMT\nfoo=bar; Expires=Wed, 09 Jun 2021 10:18:14 GMT\nurlSafeData: Hello%2C%20world%21\n',
    },
    extensions: NOTHING,
  };
  const text = example.value.given === 'serialised' ? example.value.text : '';

  it('has a cookie on each line, commas and all', () => {
    expect(valuesOf('set-cookie', text)).toEqual([
      'lang=en-US; Expires=Wed, 09 Jun 2021 10:18:14 GMT',
      'foo=bar; Expires=Wed, 09 Jun 2021 10:18:14 GMT',
      'urlSafeData: Hello%2C%20world%21',
    ]);
  });

  it('is one value for any other header', () => {
    expect(valuesOf('Link', text)).toEqual([text]);
  });
});
