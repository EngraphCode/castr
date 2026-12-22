/** Why `Discriminator`, in `types/shape.ts`, holds each of its strings. */

import type { Reasons } from './reason.js';

export const DISCRIMINATOR_REASONS: Reasons = {
  leaves: {
    'Discriminator.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Discriminator.key': { why: 'data', what: 'the key of an object that tells schemas apart' },
    'Discriminator.mapping': { why: 'data', what: 'the values of the key that name a schema' },
  },
  asks: [],
};
