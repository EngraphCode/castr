# Amendment 0.12.0: rows for annotations

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

Clause: SPEC-N-5. An annotation is what a document says about a shape or a boundary without
changing which values are accepted. Oak's v1 document uses nine: four on a schema, and five on an
operation and its parts. `default` already has its row in B.3, which needs a JSON Schema cell only.

## New text: annotations of a schema

Ready to paste into Appendix B as a section of its own. The editor gives its number.

### B.x OpenAPI 3.1 and 3.2 to Zod, TypeScript, JSON Schema and endpoint definitions: annotations

Each row classes its own keyword and no other. These rows are for a schema that holds no `$ref`.
They say nothing of a schema that holds both `example` and `examples`, nor of a value that holds a
number for which there is no JavaScript number, such as `1e400`.

| Row              | Zod                                                                                                                                                                                                | TypeScript                                     | JSON Schema                                                               | Endpoint definitions |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------- | -------------------- |
| `title: T`       | Carried: `title: T` in the schema's `.meta(…)`                                                                                                                                                     | By companion (Zod): a type holds no annotation | Carried: `title: T`                                                       | By companion (Zod)   |
| `description: T` | Carried: `description: T` in the schema's `.meta(…)`                                                                                                                                               | By companion (Zod): a type holds no annotation | Carried: `description: T`                                                 | By companion (Zod)   |
| `example: X`     | Carried: `examples: [X]` in the schema's `.meta(…)`. The model holds one list of examples, and OpenAPI deprecates `example` in favour of `examples`, so one `example` is a list of one (SPEC-PR-1) | By companion (Zod): a type holds no annotation | Carried: `examples: [X]`, for the same reason                             | By companion (Zod)   |
| `default: D`     | As in B.3                                                                                                                                                                                          | As in B.3                                      | Carried: `default: D`. It is an annotation and inserts nothing (SPEC-P-6) | As in B.3            |

A schema has one `.meta(…)`, which holds all that is said of it. It stands on the schema itself,
before `.exactOptional()` where the property is optional: `z.string().meta({…}).exactOptional()`.

## New text: annotations of an operation and its parts

The same section, after the table above.

These belong to the boundary and not to any schema (section 3, "Boundary"). They are never merged
into a schema's own words. Where a cell says "outside the target", nothing is written there and the
model holds the construct. The check that shows it is SPEC-G-8, part 1: the whole document returns
from the model.

| Row                                  | Zod                | TypeScript         | JSON Schema        | Endpoint definitions (SPEC-E-1)                       |
| ------------------------------------ | ------------------ | ------------------ | ------------------ | ----------------------------------------------------- |
| An operation's `summary: T`          | Outside the target | Outside the target | Outside the target | Carried: `summary: T` on the endpoint                 |
| An operation's `description: T`      | Outside the target | Outside the target | Outside the target | Carried: `description: T` on the endpoint             |
| A parameter's `description: T`       | Outside the target | Outside the target | Outside the target | Carried: `description: T` on the endpoint's parameter |
| A response's `description: T`        | Outside the target | Outside the target | Outside the target | Carried: `description: T` on the endpoint's response  |
| A response header's `description: T` | Outside the target | Outside the target | Outside the target | Carried: `description: T` on the response's header    |

The text above depends on two other drafts: "outside the target" is in `vocabulary.md`, and SPEC-G-8
is in `what-returns.md`.

**No evidence for the last column of this table.** The prototype leaves all five out of the endpoint
definitions, and gives no rejection. What is missing is the five fields, and a test that compares
them with the raw document. The column states what SPEC-E-1 asks for in `report-and-endpoints.md`.

## What it replaces

Nothing in Appendix B. The row `default: D` of B.3 gains a JSON Schema cell and keeps its three
others.

## Evidence

Run on 19 December 2026 against Oak's v1 document (1.1.1), on the prototype at commit `9683f1cb`.
Test files are under `lib/tests-picture/design/slice/`. The document's 206 outermost schemas hold 3
titles, 610 descriptions, 122 examples and 18 defaults. Its 32 operations hold 32 summaries, 32
descriptions, 77 descriptions of parameters, 125 of responses and 1 of a header.

| Cells                                      | What shows it                                                                                                                                                                                                                                                                                      |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Zod, the four of a schema                  | `oak-from-zod.e2e.test.ts`, "all 206 of them, with no difference that is not in the list": each returns from the written Zod, with `example` as `examples` 122 times. One description taken out is found ("a description")                                                                         |
| Zod, the exact `.meta(…)`                  | `write/zod/module.integration.test.ts`, "says of a schema what its source said, each example whole"                                                                                                                                                                                                |
| JSON Schema, the four of a schema          | `write/json-schema/document.unit.test.ts`, "keeps names, references and what is said, with only the definitions it uses", on a schema made for the test. On Oak's document no test compares them. A separate run did: the words are the same at 206 of 206 addresses                               |
| `example` is a list of one                 | `openapi-says.unit.test.ts`, "so one of either is one value"                                                                                                                                                                                                                                       |
| The model holds all nine                   | `oak-returns.e2e.test.ts`, "with no difference that is not in the list": all nine return. A description taken out of an operation, and one out of a schema, are each found                                                                                                                         |
| TypeScript writes none of the nine         | `write/types/schema.unit.test.ts` writes a type for a schema with a title, a description, a default and examples, and it is the type written by hand. No test looks for comments. A separate run changed each of the nine in turn: the text of the module stayed the same, and it holds no comment |
| Zod and JSON Schema write no boundary word | No test. The same run changed each of the five of an operation and its parts in turn: the text of both outputs stayed the same                                                                                                                                                                     |
| Endpoint definitions, the four of a schema | No test. The same run: the text of the endpoint definitions stayed the same for all four                                                                                                                                                                                                           |
| Endpoint definitions, the other five       | None: see above                                                                                                                                                                                                                                                                                    |

## Limits the runs found

- **Words beside a reference.** Where a schema says `$ref` and `title` together, Castr writes
  `.meta({title})` on the schema referred to. Zod then reports the target's description and examples
  too, as if the source had said them there. JSON Schema keeps the two apart. Oak's document has no
  case of it, so the rows leave it out. It needs a row of its own before SPEC-C-1 is advertised.
- **A number no JavaScript number stands for.** In an example, the prototype refuses it in Zod as
  `UNEXPRESSIBLE` and in JSON Schema as `NOT-YET-BUILT` (both tests are named "an example no double
  is"). A default is written by the same code, and no test covers it. The row `default: D` of B.3 says "Carried" for every `D`, and so says too much: it
  needs the same limit as the rows here.
- **`example` beside `examples`** is refused as `NOT-YET-BUILT`, because the source does not say
  which comes first (`openapi-says.unit.test.ts`, "both at once are refused, for which comes first is
  not said").

## What breaks if the owner says no

- **To the rows of a schema:** Castr may not write the 753 annotations of Oak's schemas, and a reader
  of the Zod or the JSON Schema has no words to show a person or a model.
- **To the fields of the endpoint definitions:** the words of an operation and its parameters reach
  no output but the returned OpenAPI document. A consumer that makes a tool from an operation would
  read the source document again for them. A parameter's schema cannot stand in: of 77, 7 have no
  description and 3 have a different one.
- **To "outside the target" in TypeScript:** Castr would write these words as comments in the types.
  Nothing has been run that does so.

## The owner's words

On `default`, 2 November 2026, in SPEC-P-6: "Annotation only, but with clear warning logging to
support resolution in the consuming app".
