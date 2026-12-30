/** A choice decided by one key, and the key that OpenAPI says tells schemas apart. */

import type { Group } from '../kinds.js';

export const DISCRIMINATOR: Group = {
  unit: 'P8e',
  kinds: {
    'Zod schema': {
      $ZodDiscriminatedUnion: {
        held: ['ByKey', 'ByKey.key', 'ByKey.otherwise', 'KeyedBranch.on', 'KeyedBranch.shape'],
      },
    },
    'OpenAPI text': {
      // It is said of a shape, and so decides nothing.
      'OT-122': { held: ['Said.discriminator'] },
      // It is said of any shape, and not only of a choice: a parent is one.
      'OT-124': { held: ['Said.discriminator', 'Discriminator.mapping'] },
      'OT-125': { held: ['Discriminator.otherwise'] },
    },
    'OpenAPI schema vocabulary': {
      'schema.discriminator': { held: ['Said.discriminator'] },
      'discriminator.propertyName': { held: ['Discriminator.key'] },
      'discriminator.mapping': { held: ['Discriminator.mapping', 'Edge.target'] },
      'discriminator.defaultMapping': { held: ['Discriminator.otherwise'] },
      'discriminator[x-]': { held: ['Discriminator.extensions'] },
    },
  },
};
