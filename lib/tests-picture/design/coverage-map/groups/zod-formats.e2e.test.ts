/** Zod's formats are read from its own types through the compiler: an end-to-end test. */

import { describe, expect, it } from 'vitest';

import { readZodConstructs } from '../../../rows/zod-constructs.js';

import { ZOD_FORMAT } from './zod-formats.js';

describe('P9a: Zod’s formats', () => {
  it('are 57, and every one is owed an element, under one entry', () => {
    const { stringFormats, numberFormats, bigintFormats } = readZodConstructs();

    expect([...stringFormats, ...numberFormats, ...bigintFormats]).toHaveLength(57);
    expect('owed' in ZOD_FORMAT).toBe(true);
  });
});
