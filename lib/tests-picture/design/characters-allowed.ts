/**
 * The files that may work on characters, each with its reason. The list is exact: every other
 * file of this folder works on syntax trees and data alone, and a file that stops working on
 * characters leaves the list.
 *
 * Castr itself has the first three kinds and no more, in the owner's words: "no string
 * manipulation for compilation-decompilation" (19 December 2026).
 */

/** Paths in this folder, each with why the file works on characters. */
type Allowed = Readonly<Record<string, string>>;

/** A parser of a grammar that a specification defines, with the printer that reverses it. */
export const GRAMMARS: Allowed = {
  'slice/grammar/content-encoding.ts': 'the name of a content encoding, whose letters have no case',
  'slice/grammar/cursor.ts': 'the one place that moves over characters, for the other grammars',
  'slice/grammar/decimal.ts': 'a decimal number, read and printed',
  'slice/grammar/header-name.ts': 'the name of a header, whose letters have no case',
  'slice/grammar/lines.ts': 'where the lines of a source start',
  'slice/grammar/media-type.ts': 'a media type, read and printed',
  'slice/grammar/path-template.ts': 'a templated address, read and printed',
  'slice/grammar/pointer.ts': 'a JSON Pointer, read and printed',
  'slice/grammar/reference.ts': 'a reference, read and printed',
  'slice/grammar/runtime.ts': 'a runtime expression, read and printed',
  'slice/grammar/scheme-name.ts': 'the name of an HTTP scheme, whose letters have no case',
  'slice/grammar/status.ts': 'the key of a response, read and printed',
  'slice/grammar/template-literal.ts': 'the fixed texts of a template literal, joined',
  'slice/grammar/version.ts': 'the version of OpenAPI, read and printed',
  'slice/read/source.ts': 'the language reads the text of a JSON string',
  'slice/tree.ts': 'the compiler is given names, which its own scanner checks, and prints the code',
};

/** The wording, for a person, of what Castr refuses. */
export const REFUSALS: Allowed = {
  'slice/render/refusal.ts': 'a refusal, held as data, becomes sentences',
};

/** The wording, for a person, of a fault in Castr itself. Nothing but that wording is allowed. */
export const FAULTS: Allowed = {
  'boundaries.ts': 'a place that should hold a part of some kind does not',
  'nothing-else.ts': 'a value holds a field its type does not have',
};

/** Files that judge, measure or plant, for the tests alone. No file of Castr imports one. */
export const JUDGES: Allowed = {
  'coverage-map/kinds.ts': 'words what is wrong with the map of what is covered',
  'elements.ts': 'names the elements of the types',
  'evaluate-scalars.ts': 'judges a value that is a string, as JSON Schema and Zod do',
  'evaluate.ts': 'judges a value that is a string, as JSON Schema and Zod do',
  'official-suite/compatibility.ts': 'words a fault in the official tests',
  'official-suite/members.ts': 'words a fault in the official tests',
  'official-suite/resources.ts': 'words a fault in the official tests',
  'official-suite/suite.ts': 'reads the files of the official tests',
  'planted-facts.ts': 'plants facts in the text of the types',
  'slice/proof/agree.ts': 'reads documents without Castr, and words where two readings differ',
  'slice/proof/boundaries.ts': 'reads documents without Castr, and words where two readings differ',
  'slice/proof/from-zod.ts': 'reads documents without Castr, and words where two readings differ',
  'slice/proof/samples.ts': 'makes values to try, strings among them',
  'slice/proof/stated.ts': 'reads documents without Castr, and words where two readings differ',
  'slice/proof/whole.ts': 'reads documents without Castr, and words where two readings differ',
  'string-formats.ts': 'judges a string by its format, with Zod and Ajv',
  'string-leaves.ts': 'names the strings of the types',
  'type-files.ts': 'finds the files of the types',
  'zod-in/audit-defaults.ts': 'audits how a Zod module is written',
  'zod-in/audit-modules.ts': 'audits how a Zod module is written',
  'zod-in/audit-source.ts': 'audits how a Zod module is written',
  'zod-in/constructs.ts': 'examples of Zod, regular expressions among them',
  'zod-in/inventory.ts': 'names the constructs of Zod',
};
