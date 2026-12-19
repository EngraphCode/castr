/** What a generator is asked to put in the module it writes. */
export type ModuleContents = 'schemas' | 'schemas and endpoints';

/**
 * What the picture judges: something that reads a document from a file, as a consumer
 * would give it, and gives the text of the one TypeScript module it generates, or
 * `undefined` where it generates none.
 *
 * Whatever it throws or rejects with is taken as its own answer to the document, and
 * becomes a cell.
 */
export type Generator = (file: string, contents: ModuleContents) => Promise<string | undefined>;
