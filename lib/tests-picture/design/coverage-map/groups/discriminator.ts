/** A choice decided by one key. */

import type { Group } from '../kinds.js';

export const DISCRIMINATOR: Group = {
  unit: 'P8e',
  kinds: {
    'Zod schema': {
      $ZodDiscriminatedUnion: { owed: 'a choice decided by one key has no element yet' },
    },
    'OpenAPI text': {
      'OT-122': { owed: 'a discriminator: no element' },
      'OT-124': { owed: 'a discriminator: no element' },
      'OT-125': { owed: 'a discriminator: no element' },
    },
    'OpenAPI schema vocabulary': {
      'schema.discriminator': { owed: 'the key that chooses, said of a shape: no element' },
      'discriminator.propertyName': { owed: 'the key that chooses: no element' },
      'discriminator.mapping': { owed: 'which shape each value of the key chooses: no element' },
      'discriminator.defaultMapping': {
        owed: 'the shape chosen where the key is absent or its value is in no mapping: no element',
      },
      'discriminator[x-]': { owed: 'fields no format defines, on this object: no place for them' },
    },
  },
};
