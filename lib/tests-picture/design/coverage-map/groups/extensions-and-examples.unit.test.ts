import { describe, expect, it } from 'vitest';

import { owedIn } from '../kinds.js';

import { EXTENSIONS_AND_EXAMPLES } from './extensions-and-examples.js';

describe('P8a: extensions and examples', () => {
  it('owes these kinds, and no other', () => {
    expect(owedIn(EXTENSIONS_AND_EXAMPLES)).toEqual([
      'OpenAPI info[x-]',
      'OpenAPI contact[x-]',
      'OpenAPI license[x-]',
      'OpenAPI server-variable[x-]',
      'OpenAPI components[x-]',
      'OpenAPI paths[x-]',
      'OpenAPI external-documentation[x-]',
      'OpenAPI parameter.example',
      'OpenAPI media-type.example',
      'OpenAPI responses[x-]',
      'OpenAPI header.example',
      'OpenAPI oauth-flows[x-]',
      'OpenAPI oauth-flows/implicit[x-]',
      'OpenAPI oauth-flows/password[x-]',
      'OpenAPI oauth-flows/client-credentials[x-]',
      'OpenAPI oauth-flows/authorization-code[x-]',
      'OpenAPI oauth-flows/device-authorization[x-]',
      'OpenAPI text OT-097',
    ]);
  });
});
