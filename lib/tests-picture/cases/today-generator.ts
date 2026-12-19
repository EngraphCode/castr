import { generateZodClientFromOpenAPI } from '../../src/index.js';

import type { Generator } from './generator.js';

const TEMPLATES = {
  schemas: 'schemas-only',
  'schemas and endpoints': 'schemas-with-metadata',
} as const;

/**
 * Castr as it is today, through its public generation function. This is the only file of
 * the picture that imports Castr's source.
 */
export const todayGenerator: Generator = async (file, contents) => {
  const result = await generateZodClientFromOpenAPI({
    input: file,
    disableWriteToFile: true,
    template: TEMPLATES[contents],
  });
  return result.type === 'single' ? result.content : undefined;
};
