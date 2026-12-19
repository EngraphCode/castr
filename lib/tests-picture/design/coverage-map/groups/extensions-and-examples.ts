/** Fields no format defines, on the objects that have no place for them, and what an example may be. */

import type { Group } from '../kinds.js';

export const EXTENSIONS_AND_EXAMPLES: Group = {
  unit: 'P8a',
  kinds: {
    OpenAPI: {
      'info[x-]': { owed: 'fields no format defines, on this object: no place for them' },
      'contact[x-]': { owed: 'fields no format defines, on this object: no place for them' },
      'license[x-]': { owed: 'fields no format defines, on this object: no place for them' },
      'server-variable[x-]': {
        owed: 'fields no format defines, on this object: no place for them',
      },
      'components[x-]': { owed: 'fields no format defines, on this object: no place for them' },
      'paths[x-]': { owed: 'fields no format defines, on this object: no place for them' },
      'external-documentation[x-]': {
        owed: 'fields no format defines, on this object: no place for them',
      },
      'parameter.example': { owed: 'one example given without a name: examples are held by name' },
      'media-type.example': { owed: 'one example given without a name: examples are held by name' },
      'responses[x-]': { owed: 'fields no format defines, on this object: no place for them' },
      'header.example': { owed: 'one example given without a name: examples are held by name' },
      'oauth-flows[x-]': { owed: 'fields no format defines, on this object: no place for them' },
      'oauth-flows/implicit[x-]': {
        owed: 'fields no format defines, on this object: no place for them',
      },
      'oauth-flows/password[x-]': {
        owed: 'fields no format defines, on this object: no place for them',
      },
      'oauth-flows/client-credentials[x-]': {
        owed: 'fields no format defines, on this object: no place for them',
      },
      'oauth-flows/authorization-code[x-]': {
        owed: 'fields no format defines, on this object: no place for them',
      },
      'oauth-flows/device-authorization[x-]': {
        owed: 'fields no format defines, on this object: no place for them',
      },
    },
    'OpenAPI text': {
      'OT-097': {
        held: ['Example.value'],
        owed: 'one form of an example only: not its data beside its serialised form, and not an example that gives no value',
      },
    },
  },
};
