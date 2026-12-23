# Amendment 0.12.0: the JSON Schema column

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

Clause: SPEC-N-5, a new part of Appendix B. It gives JSON Schema 2020-12 its outcome for 65 of the 74
constructs in Oak's v1 document. The other nine are annotations, and are in `rows-annotations.md`.

## New text

### B.y OpenAPI 3.1 and 3.2 to JSON Schema 2020-12

**What holds for every row.** Each of these is said once here and not again in a row.

- _The same keyword._ Every schema keyword in these rows is a keyword of JSON Schema 2020-12 with the
  same meaning. Castr writes it as the source has it, except where the cell says otherwise.
- _The dialect._ A schema that stands alone opens with
  `$schema: "https://json-schema.org/draft/2020-12/schema"`, the standard dialect (SPEC-P-3). Schemas
  written together, to go in a root the caller makes, have none: the caller states it at that root.
- _Named schemas._ A schema that uses a named one holds it in `$defs`, at its own root, under the name
  the document gives it. `$defs` holds every definition the schema uses, by however many steps, and no
  other. It is left out where there is none. Schemas written together share one `$defs`.
- _Closing._ An object that states no policy for unknown keys has been closed before it is written
  (SPEC-P-1). It is written with `additionalProperties: false`, or with
  `unevaluatedProperties: false` where one closure covers several schemas. Where Castr left it as it
  stands, because every branch of a choice beside it is closed, nothing is added.
- _Key order._ The order of keys means nothing in JSON Schema, and Castr does not keep the source's.
  It writes `$schema`; the annotations; `type`; the other keywords; `$defs`. The keys of `properties`
  keep the source's order, but names that are whole numbers come first, as in any JavaScript object.

**Schemas.** A row says nothing of a value or a case it does not name.

| Row                                                                                                          | JSON Schema 2020-12                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `$ref` to an entry of `components.schemas`                                                                   | Carried: `$ref: "#/$defs/<name>"`, the name escaped as a JSON Pointer in a URI. The address differs because the definitions stand in `$defs`                     |
| `type: string`, `type: number`, `type: boolean` or `type: null`                                              | Carried: the same                                                                                                                                                |
| `type: [..]`, a list of two or more of those four                                                            | Carried: the same types, always in the order `string`, `number`, `boolean`, `null`                                                                               |
| `const: V`, where `V` is a text and `type` is `string`                                                       | Carried: the same, with `type: string` beside it                                                                                                                 |
| `enum: [..]` of two or more texts, where `type` is `string`                                                  | Carried: the same values in the same order, with `type: string` beside it                                                                                        |
| `enum: [V]` of one text, where `type` is `string`                                                            | Carried: `const: V`, with `type: string` beside it. The model holds a list of values and not which keyword stated it, and the two keywords accept the same value |
| `format: uri`, in a schema whose `type` is `string` and no other type                                        | Carried with a declared limit (SPEC-P-3): the same. A validator refuses a text that is not a URI only if it has been told to check `format`                      |
| `maximum: N`                                                                                                 | Carried: the same                                                                                                                                                |
| `type: array` with `items: S`                                                                                | Carried: the same, with `S` written by these rows                                                                                                                |
| `minItems: N`                                                                                                | Carried: the same                                                                                                                                                |
| `type: object`                                                                                               | Carried: the same, and closed as said above                                                                                                                      |
| `properties`, an entry keyed by a property's name                                                            | Carried: the same, with its schema written by these rows                                                                                                         |
| `required`, where `properties` holds each name                                                               | Carried: the same names, in the order of `properties`. An empty list is left out, because it requires nothing                                                    |
| `additionalProperties: false`                                                                                | Carried: the same                                                                                                                                                |
| `additionalProperties: S`, where `S` is a schema other than `true`, `{}` and `false`, beside no `properties` | Carried: the same, with `S` written by these rows                                                                                                                |
| `propertyNames: {type: string}`                                                                              | Carried: the same. It refuses nothing, because every property name is a string. Zod and TypeScript write nothing for it (B.2)                                    |
| `anyOf`                                                                                                      | Carried: the same, each branch written by these rows, in the source's order                                                                                      |
| `oneOf`                                                                                                      | Carried: the same, each branch written by these rows, in the source's order. `type: object` beside it stays beside it                                            |

**The document's structure.** Castr writes one JSON Schema for each schema that stands at an address
(SPEC-S-4). Structure decides the address. It is never written inside a schema, except the name of a
schema in `$defs`.

| Row                                                                                                                                                                                                                                                                                                                                                                                    | JSON Schema 2020-12                                                                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `components.schemas`, an entry keyed by a component name                                                                                                                                                                                                                                                                                                                               | Carried as structure: the schema at `components`, name. It is also an entry of `$defs` in each schema that uses it                                           |
| `paths`, an entry keyed by a path template; a path item's `get` or `post`                                                                                                                                                                                                                                                                                                              | Carried as structure: the path's own text and the method, as two keys of each address under them                                                             |
| `operationId`                                                                                                                                                                                                                                                                                                                                                                          | Carried as structure: a second address for each schema of the operation, under `operations`, which leads to the same schema                                  |
| `parameters`, with a parameter's `in` (`path` or `query`), `name` and `schema: S`                                                                                                                                                                                                                                                                                                      | Carried as structure: `S` at `parameters`, path, method, location, name                                                                                      |
| `requestBody`, its `content` keyed by a media type, and the media type's `schema: S`                                                                                                                                                                                                                                                                                                   | Carried as structure: `S` at `bodies`, path, method, media type                                                                                              |
| `responses` keyed by an exact status code, a response's `content` keyed by a media type, and the media type's `schema: S`                                                                                                                                                                                                                                                              | Carried as structure: `S` at `responses`, path, method, status, media type                                                                                   |
| A response's `headers` keyed by a header's name, and the header's `schema: S`                                                                                                                                                                                                                                                                                                          | Carried as structure: `S` at `headers`, path, method, status, name                                                                                           |
| `openapi`                                                                                                                                                                                                                                                                                                                                                                              | Read: it selects the version the document is read as, and nothing is written                                                                                 |
| A parameter's `required`; a request body's `required`; and all document content: `info` and its `title`, `version` and `description`; `externalDocs` and its `url`; `servers` and a server's `url`; `tags` and a tag's `name`; an operation's `tags`; an operation's `security` and each entry of a requirement; `components.securitySchemes` and a scheme's `type: http` and `scheme` | Outside the target: nothing is written. The model holds each one, and the check that shows it is SPEC-G-8, part 1: the whole document returns from the model |

## What it replaces

Nothing. Appendix B of version 0.11.1 has no JSON Schema column.

## Evidence

Run on 19 December 2026 at commit 9683f1cb of the branch `design/model-prototype`, on Oak's v1
document. Test names are under `lib/tests-picture/design/slice/`. All 111 tests of the five files
used passed.

**The whole document, by kept tests:**

- `oak-samples.e2e.test.ts`, "JSON Schema written of Oak's document", "decides every sample as Ajv
  does by the raw document": 206 schemas, 77,729 samples (29,120 accepted, 48,609 refused), 0
  disagreements. "are 206, and each is walked" counts the schemas, with their addresses, in the raw
  text and not in what Castr read.
- `oak-returns.e2e.test.ts`, "with no difference that is not in the list": the same writer, writing
  OpenAPI, gives back every keyword but `example` and a one-value `enum`.

**The whole document, by a run by hand.** Each of the 206 schemas was compared with the raw one,
keyword by keyword. Every difference was one of five. No kept test holds this comparison.

| Difference                                                 | Times                                  |
| ---------------------------------------------------------- | -------------------------------------- |
| `$schema` at the root                                      | 206, all with the standard address     |
| `$ref` to `#/$defs/` in place of `#/components/schemas/`   | 93, each with its one entry in `$defs` |
| `example: x` as `examples: [x]` (`rows-annotations.md`)    | 122                                    |
| `enum` of one value as `const`                             | 4                                      |
| `additionalProperties: false` that the source did not have | 1, the request body                    |

**By row.** The number is how many times Castr wrote it for Oak. "Form" is a case of "decides as its
source does" in `write/json-schema/document.unit.test.ts`.

| Row                                            | Written                       | Named test                                                                                                                      |
| ---------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `$ref`, and `$defs`                            | 93                            | Form "a reference"; "keeps names, references and what is said, with only the definitions it uses", which shows the escaped name |
| `string`, `number`, `boolean`, `null`          | 623, 141, 17, 1               | Forms "text", "a number", "true or false", "null"                                                                               |
| A list of types                                | 8, all `string`, `null`       | Form "text or null"                                                                                                             |
| `const`; `enum` of several                     | 85, 4 of them from `enum`; 40 | Forms "one text", "one of some texts"                                                                                           |
| `format: uri`                                  | 5                             | Form "an address"; `oak-samples.e2e.test.ts`, "is known to differ on 7 texts of `uri`, at 5 places, where it is Zod"            |
| `maximum`                                      | 9                             | Form "a greatest number"; "one `maximum` is one more" and "is one less" are seen in JSON Schema                                 |
| `type: array`, `items`; `minItems`             | 138; 1                        | Forms "a list", "a list with a least length"                                                                                    |
| `type: object`, `properties`, `required`       | 262, 244, 240                 | Forms "a closed object", "a closed object that requires nothing"                                                                |
| `additionalProperties: false`, and closing     | 244                           | Form "an object whose closure was supplied"; "the request body left open is seen, and nothing else is", "in JSON Schema"        |
| `additionalProperties: S` with `propertyNames` | 2                             | Form "an object of any keys, each value of one shape"                                                                           |
| `anyOf`; `oneOf` beside `type: object`         | 9; 16                         | Forms "any of some shapes", "an object beside exactly one of some closed objects"                                               |

**The addresses, and what is not in a schema, by a run by hand.** One thing at a time was changed in
Oak's JSON, every schema was written again, and the two sets were compared as text, with their
addresses. Writing the same document twice gave the same text. In every case but the last, no schema
that kept its address changed.

| Changed in the document                                                                                                                            | Result                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `openapi`, from 3.1.0 to 3.1.1                                                                                                                     | Same                                                                                   |
| Each of: `info`; `externalDocs`; `servers`; `tags`; every operation's `tags`; every `security`; that with `securitySchemes`; the scheme's `scheme` | Same                                                                                   |
| `required` of every query parameter, or of the request body, reversed                                                                              | Same                                                                                   |
| Every `operationId`                                                                                                                                | The 203 addresses under `operations` change                                            |
| A path, a method, a status, a query parameter's `name`, a header's name                                                                            | The addresses that hold it change                                                      |
| The name of a component                                                                                                                            | Its address changes, and so does the text of each schema that uses it, at 62 addresses |

- **Addresses.** The test of 77,729 samples finds each schema at the address worked out from the raw
  text. `write/json-schema/document.unit.test.ts`, "are where the Zod module has them" and "can share
  one set of definitions, as a tool’s input needs", shows the second address and the shared `$defs`.
- **What the model holds.** `oak-returns.e2e.test.ts`, as above: none of its three allowed
  differences touches a construct of the last row.
- **`openapi`.** `read/boundary.unit.test.ts`, "with the version of its source in the record, and not
  in what it says", also run and passed.

**Runs by hand, with no kept test:** the fixed order of a list of types; an empty `required` left
out; the order of `required` and of keys; and that ajv accepts "not a uri" under `format: uri` when
told not to check formats, and refuses it when told to.

**No evidence:**

- `unevaluatedProperties: false` in a document Castr closed. Oak's document gets none: of its 17
  objects with no policy, 16 stand as they are and 1 is closed alone. The writer can write it (forms
  "by the model" and "by the model, with no type stated"), but the closing step refuses the objects
  that would need it. The clause that owns it is SPEC-P-1.
- `propertyNames: true` and `propertyNames: {}`, which row B.2 covers for Zod and TypeScript. The
  prototype refuses both as `NOT-YET-BUILT`, so the row here names `{type: string}` alone.

**Where a draft and the evidence disagree.** `capability-and-home.md`, `checks.md`,
`closure-and-proof.md` and `surface.md` give 63,103 samples. At this commit the same test has 77,729, still with 0
disagreements.

## What breaks if the owner says no

- **To the column:** SPEC-C-1 gains JSON Schema as an output in `capability-and-home.md`, and
  SPEC-PR-2 wants an outcome for every construct in every output. Without these rows it cannot be
  advertised.
- **To `enum` of one value as `const`:** the model would have to record which keyword its source
  used.
- **To `required` as outside the target:** a tool's input is made from several parameters, and the
  caller writes its `required` list from the endpoint definitions. A JSON Schema of one parameter
  has no place to say it.
