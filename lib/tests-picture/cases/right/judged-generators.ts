import type { Generator } from '../generator.js';
import { todayGenerator } from '../today-generator.js';

import type { GeneratorRecord } from './expectations.js';
import { TODAY } from './today/index.js';

/** A generator the picture judges, with the record it is held to. */
interface JudgedGenerator {
  readonly name: string;
  readonly generator: Generator;
  readonly record: GeneratorRecord;
}

/**
 * Every generator the picture judges. `pnpm picture` prints what each does, and the tests
 * run once for each, so a generator added here is held to a record of its own.
 */
export const JUDGED_GENERATORS: readonly JudgedGenerator[] = [
  { name: 'Castr today', generator: todayGenerator, record: TODAY },
];
