# Seams: where each part of Castr lives

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

Clauses: SPEC-AR-4 (rewritten) and SPEC-N-2 (answered and retired). It rests on Appendix C of
`string-exceptions.md`, which lists the parsers and printers.

Test names are files under `lib/tests-picture/design/` on the branch `design/model-prototype`.

## What is decided

1. Castr's new core is **one workspace**, `core/`, a private package named
   `@engraph/castr-core`. Its parts are directories, not packages.
2. The directories stand in **one order**. Each imports only from those above it. That one
   rule keeps the model free of every format and keeps a writer from reading a source.
3. **One directory, `grammar`, reads the characters of a text or makes a text.** Everything
   else works on values and syntax trees.

## SPEC-AR-4, new text

Ready to paste, in place of the whole clause.

> - **SPEC-AR-4 Seams follow the concepts.**
>
>   > Compiler and generator are indeed different, schema and implementation are different.
>
>   The model, each format's parser and writer, each generator and the command line are
>   separate units, in as many workspaces and packages as make the architecture
>
>   > more elegant, functional, maintainable… the goal is excellence.
>
>   They are in two workspaces. `core` holds the compiler and decompiler. `lib` is the package
>   a consumer installs: it holds the public entry, which adds nothing to what `core` exports,
>   and the command line, which is the only part that opens a file. `lib` imports `core`
>   through its one entry file, and `core` never imports `lib`.
>
>   Inside `core/src` each unit is a directory with one `index.ts`, through which the others
>   import it. The table is in order: a directory imports only from directories above it.
>
>   | Directory                        | What it holds                                                                                                       |
>   | -------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
>   | `result`                         | `Result`, and the ways to join several                                                                              |
>   | `model`                          | The types of shapes, boundaries and the whole document, and finding a definition in one                             |
>   | `exact`                          | Arithmetic and comparison of exact numbers                                                                          |
>   | `rejection`                      | Located rejections and places                                                                                       |
>   | `report`                         | The entries of the run's report                                                                                     |
>   | `grammar`                        | The named grammars, one directory each                                                                              |
>   | `source`                         | A document as a tree of values, each with its place, made from text or from a value                                 |
>   | `reader`                         | An OpenAPI document into the model                                                                                  |
>   | `faults`                         | Whether a model holds together: edges to nothing, things defined twice, a template that is not its parts            |
>   | `closing`                        | What the shapes around an object say of its unknown keys, and the closures of SPEC-P-1                              |
>   | `edit`                           | Changes to a model, each giving a new model                                                                         |
>   | `addresses`                      | Which schema stands at which address, the same for every output                                                     |
>   | `tree`                           | Building TypeScript syntax trees                                                                                    |
>   | `zod`, `typescript`, `endpoints` | The writer of Zod; the writer of types, and beside it the generator of the `paths` module; the endpoint definitions |
>   | `json-schema`                    | The writer of JSON Schema                                                                                           |
>   | `openapi`                        | The writer of OpenAPI documents, whose schemas it takes from `json-schema`                                          |
>   | `zod-reader`, `describe`         | Kept for the Zod reader, and for document content and endpoints given as data. Empty until SPEC-N-3 is answered     |
>   | `compile`                        | The entry points of SPEC-S-1, which join the rest. Nothing imports it but `core/src/index.ts`                       |
>
>   No directory on a line with others imports another on that line. No writer or generator
>   imports `source` or `reader`, and no reader imports a writer or `tree`, although the order
>   alone would allow some of these.
>
>   `grammar` is the only place that reads the characters of a text or makes a text. It holds
>   the named parsers and printers of Appendix C.1 and C.2, one directory for each grammar,
>   and the two calls that end a run: the compiler's printer, given a finished syntax tree, and
>   `JSON.stringify`, given a finished value. Where a grammar is both read and written, its
>   parser and its printer stand side by side, and reading what was printed gives back the same
>   data. No other directory prints one of these strings for itself.
>
>   The proofs are in `core/proof`, outside `src`. A proof imports `core/src/index.ts` and the
>   writers' tables, and nothing in `core/src` imports a proof. What judges a proof (the
>   reference validator, the samples, the independent walk of a document) imports nothing of
>   `core/src`.
>
>   A required check reads the import graph and fails on an edge this clause does not allow,
>   on a circle, and on a file nothing imports.

The check named in the last paragraph does not exist yet. `lib` has one of the same kind
(`lib/.dependency-cruiser.cjs`), which already refuses circles and unused files. The check for
`core` has to land before the first product file does.

## What it replaces

In section 9:

> **SPEC-AR-4 Seams follow the concepts.** […] The model, each format's parser and writer, each
> generator and the command line are separate units, in as many workspaces and packages as make
> the architecture "more elegant, functional, maintainable… the goal is excellence".

Both quotations of the owner stay as they are. The sentence between them stays too.

In section 12, this line is removed, and the change log lists `SPEC-N-2` as answered by
SPEC-AR-4:

> - **SPEC-N-2** The workspace and package seams.

## Evidence

The prototype wrote the whole path: a document read, closed, edited and written in five forms.
Its imports, counted over its files that are not tests, show what the seams have to be.

| What the prototype needed                                                                                                      | What the clause does about it                              |
| ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| Writers, edits and exact numbers all took `Result` from the reader's file (`slice/read/source.ts`)                             | `result` is its own directory, at the top                  |
| The model's root imported the reader's path-template parser, to check a template against its parts (`root.ts`)                 | That check is `faults`, so the model imports no parser     |
| Closing needs questions about the shapes around an object, and the JSON Schema writer asks the same ones (`slice/branches.ts`) | `closing` holds them, above the writers                    |
| The Zod and JSON Schema writers share one walk that gives each schema its address (`slice/write/registries.ts`)                | `addresses` holds it                                       |
| The text of a status key was made in three files (`registries.ts`, `types/members.ts`, `openapi/operation.ts`)                 | One printer, in `grammar`                                  |
| The endpoint generator took a helper from the types writer (`types/members.ts`)                                                | No writer imports another, but `openapi` and `json-schema` |
| The OpenAPI writer took its schemas from the JSON Schema writer in three places, and had no schema writer of its own           | That one import is allowed                                 |

On the grammars:

- `slice/grammar/reference.unit.test.ts`, "every reference of Oak's document, read and printed,
  is the text it was": 93 of 93. The same file checks that an independent validator (ajv) finds
  a schema by the printed reference, for awkward names.
- `slice/read/path-template.unit.test.ts` reads a template to its parts and keeps its text.
  Nothing prints one from its parts, because the model keeps the text beside them.
- The prototype's one use of string splitting in product code is in `exact.ts`, where a double
  becomes a decimal. In `core` that belongs in `grammar`.

**Not shown by anything run:**

- Media types and status keys are matched against short closed tables in the prototype. No
  parser of either grammar has been written.
- A parser for the version line of a document, which Appendix C.1 names. The prototype compares
  the whole text with a short list.
- `zod-reader` and `describe` hold nothing and have been tried by nothing. They are named so
  that reading Zod needs no new seam.
- That one workspace is better than several is a judgement. Its reasons: each workspace needs
  its own test report, unused-code check and boundary file, and turning a directory into a
  package later moves files and changes no design.

## If the answer is no

No file of the new core can be placed, so no product code starts. If only the single workspace
is refused, the order and the rule on `grammar` still stand, and each directory becomes a
package. If only the rule on `grammar` is refused, the check on strings has no one place to
allow, and each file that reads characters needs its own entry in SPEC-AR-3.

## The owner's words it rests on

- "The IR and the writers must not use string manipulation. Where that constraint is impossible
  to fulfil flag it to me and we will discuss it" (24 November 2026).
- "Generally please remain strict, no string manipulation for compilation-decompilation"
  (19 December 2026).
- The two quotations in SPEC-AR-4 (21 September 2026, `docs/SPECIFICATION.md`).
