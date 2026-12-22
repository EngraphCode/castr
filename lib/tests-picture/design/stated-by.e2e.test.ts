/**
 * Which formats state each element, and a sentence for each element only one states.
 *
 * The lists are computed from the coverage map, which is computed from the formats'
 * pinned definitions, so this is an end-to-end test.
 */

import { describe, it, expect } from 'vitest';

import { statedBy, statedOnlyBy } from './stated-by.js';

/**
 * Elements of the shape half that the map shows only JSON Schema stating. Each says what
 * meaning it is, or that another format states it by a way the computed lists do not show.
 */
const ONLY_JSON_SCHEMA: Readonly<Record<string, string>> = {
  'Alias[anchor]': 'a name within a resource, which no document files a thing under',
  'Alias[identifier]': 'an identifier of a definition, beside the place it is at',
  'ArrayPart.contains': 'that some items, between two counts, satisfy a shape',
  'ArrayPart.distinct': 'that no two items are equal',
  ByKind: 'what a shape says of each kind of value; Zod states it by its kinds of schema',
  ContentEncoding:
    'how the bytes a string holds are written as text; OpenAPI uses it too, outside the computed lists',
  'ContentMedia.shape': 'a shape for what a string holds, once it is decoded',
  'ContentMedia.type':
    'the media type of what a string holds; OpenAPI uses it too, outside the computed lists',
  'Definition.id':
    'where a definition is, which tells whose words are whose; every format states it, outside the computed lists',
  'Noted.note':
    'words for whoever maintains a schema, which no output shows as an annotation; Zod’s registries have no such thing',
  'NumberPart.multipleOf':
    'that a number is exactly a multiple of another; Zod tests it in doubles, and takes some that are not',
  'ObjectPart.count': 'how many keys an object may have',
  'ObjectPart.required': 'that a key is present, said apart from any shape for it',
  Resource: 'a part of a document with an identifier of its own',
  'Resource.dynamicAnchors': 'a name a reference in scope looks for among the resources entered',
  'Resource.id': 'the identifier of a resource',
  'Resource.vocabularies': 'the vocabularies a resource declares, for schemas written in it',
  'Said.default': 'a value suggested for a place, which inserts nothing',
  'Said.deprecated':
    'that a shape is no longer to be used; a Zod registry states it, outside the computed lists',
  'Said.description': 'words about a shape; a Zod registry states them, outside the computed lists',
  'Said.examples':
    'values given to show what a shape accepts, which assert nothing; OpenAPI states them too, outside the computed lists',
  'Said.format': 'the name of a format that decides nothing of a shape',
  'Said.title': 'a name for a person; a Zod registry states it, outside the computed lists',
  Shape: 'that a composition asserts nothing of its own; true of every format',
  'Shape[not]': 'that a value must not satisfy a shape',
  'Shape[reference-in-scope]': 'a reference resolved by where evaluation came from',
  'Shape[rest-of]': 'a closure over what a composition accounts for',
  'Shape[rest-of].items': 'a shape for the items a composition does not account for',
  'Shape[rest-of].keys': 'a shape for the keys a composition does not account for',
  'Shape[when]': 'a shape that applies only where a test holds',
  'Step[data]': 'the place of a schema inside data its dialect does not read',
  'Step[named]': 'the place of a definition filed under a name',
  StringContent: 'an encoding and a media type stated together, of one string',
  'StringContent.media': 'what a string holds, once it is decoded',
  'StringContent.written': 'how the text of a string is to be decoded',
  'StringPart.patterns':
    'that a string matches a pattern; Zod states it by formats, outside the computed lists',
  'WithContent.content': 'something said of what a string holds, which asserts nothing',
};

/** The same for Zod. */
const ONLY_ZOD: Readonly<Record<string, string>> = {
  ByKey: 'a choice that one key decides before any branch is asked',
  'ByKey.key': 'the key that decides; OpenAPI names one too, which decides nothing',
  'ByKey.otherwise': 'what is done where the key chooses no branch',
  'KeyedBranch.on': 'what the key holds, or its absence, for a branch to be chosen',
  'KeyedBranch.shape': 'the branch that is chosen',
  KeysByShape: 'that a key is one a shape accepts; an expression alone is how JSON Schema says it',
  'NumberPart.nearMultipleOf': 'that a number is a multiple of another as near as doubles show',
  'Piece[text].text': 'characters a string holds as they stand, among pieces that vary',
  'Piece[value].presence': 'whether a piece of a string may be left out',
  'Piece[value].shape': 'the shape of a value whose text is a piece of a string',
  'Said.entryNames': 'what a program calls the values of a list',
  'Said.frozen': 'that a program cannot change what is produced',
  'Shape[absent-becomes]': 'that an absent value becomes a stated one: a default that inserts',
  'Shape[absent-becomes].checked': 'whether the inserted value is checked against the shape first',
  'Shape[all].unknownKeys': 'that the sides of a conjunction reckon unknown keys together',
  'Shape[first]': 'a choice decided by the first branch that accepts, where order is meaning',
  'Template.pieces': 'that a string can be cut into pieces, each a text or the text of a value',
  'Tested.by': 'a test of what is produced, after defaults and dropped keys',
};

describe('which formats state each element', () => {
  it('gives a sentence for each element of the shape half only JSON Schema states', () => {
    expect(statedOnlyBy('JSON Schema')).toEqual(Object.keys(ONLY_JSON_SCHEMA));
  });

  it('gives a sentence for each element only Zod states', () => {
    expect(statedOnlyBy('Zod')).toEqual(Object.keys(ONLY_ZOD));
  });

  it('finds 153 elements only OpenAPI states: of an API’s boundaries, of XML, and of its discriminator', () => {
    // Neither of the other formats describes an API, writes XML or has a discriminator.
    expect(statedOnlyBy('OpenAPI')).toHaveLength(153);
  });

  it('finds elements more than one format states', () => {
    const shared = [...statedBy()]
      .filter(([, formats]) => formats.size > 1)
      .map(([element]) => element);

    expect(shared).toContain('ObjectPart.rest');
    expect(shared).toContain('Shape[all]');
    expect(shared).toContain('Shape[values]');
  });
});
