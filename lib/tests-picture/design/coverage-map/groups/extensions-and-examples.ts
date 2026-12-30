/** Fields no format defines, wherever a description may give them, and what an example may be. */

import type { Group } from '../kinds.js';

export const EXTENSIONS_AND_EXAMPLES: Group = {
  unit: 'P8a',
  kinds: {
    OpenAPI: {
      'info[x-]': { held: ['Api.informationExtensions'] },
      'contact[x-]': { held: ['Api.contact', 'Extensions'] },
      'license[x-]': { held: ['Api.licence', 'Extensions'] },
      'server-variable[x-]': { held: ['Server.variables', 'Extensions'] },
      'components[x-]': { held: ['Api.componentsExtensions'] },
      'paths[x-]': { held: ['Api.pathsExtensions'] },
      'external-documentation[x-]': { held: ['Link.extensions'] },
      'parameter.example': { held: ['Carrier.example'] },
      'media-type.example': { held: ['Media.example'] },
      'responses[x-]': { held: ['Operation.responsesExtensions'] },
      'header.example': { held: ['Carrier.example'] },
      'oauth-flows[x-]': { held: ['Scheme.by', 'Extensions'] },
      'oauth-flows/implicit[x-]': { held: ['Flow.extensions'] },
      'oauth-flows/password[x-]': { held: ['Flow.extensions'] },
      'oauth-flows/client-credentials[x-]': { held: ['Flow.extensions'] },
      'oauth-flows/authorization-code[x-]': { held: ['Flow.extensions'] },
      'oauth-flows/device-authorization[x-]': { held: ['Flow.extensions'] },
    },
    'OpenAPI text': {
      'OT-097': { held: ['Example.value', 'Carrier.example', 'Media.example'] },
    },
  },
};
