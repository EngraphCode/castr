/**
 * The name of a field of one of OpenAPI's objects, as a description states it.
 */

import { kindOfPathsKey } from './path-template.js';
import { readStatus } from './status.js';

/**
 * The fields OpenAPI 3.1 or 3.2 defines of each object that may have others too, by the names
 * its published definitions give the objects. The flows of OAuth 2 are one object here, which
 * has the fields of any of them.
 */
export const FIELDS = {
  openapi: [
    '$self',
    'components',
    'externalDocs',
    'info',
    'jsonSchemaDialect',
    'openapi',
    'paths',
    'security',
    'servers',
    'tags',
    'webhooks',
  ],
  info: ['contact', 'description', 'license', 'summary', 'termsOfService', 'title', 'version'],
  contact: ['email', 'name', 'url'],
  license: ['identifier', 'name', 'url'],
  server: ['description', 'name', 'url', 'variables'],
  'server-variable': ['default', 'description', 'enum'],
  components: [
    'callbacks',
    'examples',
    'headers',
    'links',
    'mediaTypes',
    'parameters',
    'pathItems',
    'requestBodies',
    'responses',
    'schemas',
    'securitySchemes',
  ],
  paths: [],
  'path-item': [
    '$ref',
    'additionalOperations',
    'delete',
    'description',
    'get',
    'head',
    'options',
    'parameters',
    'patch',
    'post',
    'put',
    'query',
    'servers',
    'summary',
    'trace',
  ],
  operation: [
    'callbacks',
    'deprecated',
    'description',
    'externalDocs',
    'operationId',
    'parameters',
    'requestBody',
    'responses',
    'security',
    'servers',
    'summary',
    'tags',
  ],
  'external-documentation': ['description', 'url'],
  parameter: [
    'allowEmptyValue',
    'allowReserved',
    'content',
    'deprecated',
    'description',
    'example',
    'examples',
    'explode',
    'in',
    'name',
    'required',
    'schema',
    'style',
  ],
  'request-body': ['content', 'description', 'required'],
  'media-type': [
    'encoding',
    'example',
    'examples',
    'itemEncoding',
    'itemSchema',
    'prefixEncoding',
    'schema',
  ],
  encoding: [
    'allowReserved',
    'contentType',
    'encoding',
    'explode',
    'headers',
    'itemEncoding',
    'prefixEncoding',
    'style',
  ],
  responses: ['default'],
  response: ['content', 'description', 'headers', 'links', 'summary'],
  callbacks: [],
  example: ['dataValue', 'description', 'externalValue', 'serializedValue', 'summary', 'value'],
  link: ['description', 'operationId', 'operationRef', 'parameters', 'requestBody', 'server'],
  header: [
    'content',
    'deprecated',
    'description',
    'example',
    'examples',
    'explode',
    'required',
    'schema',
    'style',
  ],
  tag: ['description', 'externalDocs', 'kind', 'name', 'parent', 'summary'],
  'security-scheme': [
    'bearerFormat',
    'deprecated',
    'description',
    'flows',
    'in',
    'name',
    'oauth2MetadataUrl',
    'openIdConnectUrl',
    'scheme',
    'type',
  ],
  'oauth-flows': [
    'authorizationCode',
    'clientCredentials',
    'deviceAuthorization',
    'implicit',
    'password',
  ],
  'oauth-flow': ['authorizationUrl', 'deviceAuthorizationUrl', 'refreshUrl', 'scopes', 'tokenUrl'],
  discriminator: ['defaultMapping', 'mapping', 'propertyName'],
  xml: ['attribute', 'name', 'namespace', 'nodeType', 'prefix', 'wrapped'],
} as const;

/** An object of OpenAPI that may have fields no format defines. */
export type FieldsOf = keyof typeof FIELDS;

/** Whether a name is a key of an object whose keys are more than a list of names. */
function isKeyOf(object: FieldsOf, name: string): boolean {
  if (object === 'responses') {
    return readStatus(name) !== undefined;
  }
  if (object === 'paths') {
    return kindOfPathsKey(name) === 'path';
  }
  return object === 'callbacks' && kindOfPathsKey(name) !== 'extension';
}

/** Whether OpenAPI defines a field of this name of an object, or takes it as one of its keys. */
export function isFieldOf(object: FieldsOf, name: string): boolean {
  const names: readonly string[] = FIELDS[object];
  return names.includes(name) || isKeyOf(object, name);
}
