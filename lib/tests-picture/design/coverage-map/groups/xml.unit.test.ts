import { describe, expect, it } from 'vitest';

import { owedIn } from '../kinds.js';

import { XML } from './xml.js';

describe('P8f: xml', () => {
  it('owes these kinds, and no other', () => {
    expect(owedIn(XML)).toEqual([
      'OpenAPI text OT-129',
      'OpenAPI text OT-130',
      'OpenAPI text OT-132',
      'OpenAPI schema vocabulary schema.xml',
      'OpenAPI schema vocabulary xml.attribute',
      'OpenAPI schema vocabulary xml.name',
      'OpenAPI schema vocabulary xml.namespace',
      'OpenAPI schema vocabulary xml.nodeType',
      'OpenAPI schema vocabulary xml.prefix',
      'OpenAPI schema vocabulary xml.wrapped',
      'OpenAPI schema vocabulary xml[x-]',
    ]);
  });
});
