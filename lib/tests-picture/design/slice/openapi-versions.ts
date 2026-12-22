/**
 * The versions of OpenAPI 3.1, listed so that none is read by its characters. A reader
 * reads these, and a writer of 3.1 gives back the one its source was in.
 */
export const VERSIONS_3_1: ReadonlySet<string> = new Set(['3.1.0', '3.1.1', '3.1.2']);
