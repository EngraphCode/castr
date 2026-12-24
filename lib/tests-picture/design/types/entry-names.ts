/**
 * What a program calls the values of a list.
 */

import type { Constant } from './constant.js';

/**
 * Names a source gives to values that a shape lists, as a TypeScript enum does. Two names may
 * be of one value. A string that has no name here is called by itself, and that is not
 * stated. A name of a value that the shape does not list is a fault.
 */
export type EntryNames = ReadonlyMap<string, Constant>;
