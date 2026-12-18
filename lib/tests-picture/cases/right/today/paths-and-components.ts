import type { FamilyExpectations } from '../expectations.js';

/** What today's Castr does with paths, path items, operations and components. */
export const PATHS_AND_COMPONENTS: FamilyExpectations = {
  'TypeScript types hold': {
    right: ['operation.requestBody', 'openapi.components', 'components.schemas'],
  },
  'endpoint definitions hold': {
    right: [
      'paths[a path template]',
      'path-item.get',
      'path-item.put',
      'path-item.post',
      'path-item.delete',
      'path-item.options',
      'path-item.head',
      'path-item.patch',
      'path-item.trace',
      'path-item.query',
      'path-item.additionalOperations',
      'path-item.parameters',
      'operation.operationId',
      'operation.description',
      'operation.parameters',
      'operation.requestBody',
      'operation.responses',
      'openapi.paths',
      'openapi.components',
    ],
  },
};
