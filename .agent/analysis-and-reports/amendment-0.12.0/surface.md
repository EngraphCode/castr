# The public surface: what a consumer can call

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

Clauses: SPEC-S-1 to SPEC-S-6 (new), SPEC-N-4 (answered and retired), and one sentence of
Appendix B.4.

Test names are files under `lib/tests-picture/design/` on the branch `design/model-prototype`.

## What is decided

1. A consumer works in steps: **read, edit if wanted, close, write**. Each step is a function
   that takes a value and gives a value. None opens a file, uses the network or takes options.
2. **Every step returns a `Result`.** A refusal says what was refused, where, and why. Nothing is
   thrown.
3. **A schema is found by its source's own names**, at the same address in every output. Every
   operation is found by its path and its method, whether or not it has an `operationId`. One
   that has an `operationId` is found by that too.
4. The model is public, so that a consumer can change an API's description without handling the
   OpenAPI document.

## New text

Ready to paste, as a subsection at the end of section 9, "The public surface".

> - **SPEC-S-1 The entry points.** The package exports these functions and the types they name,
>   and nothing else.
>
>   | Function                                  | Takes                                                                  | Gives                                                                    |
>   | ----------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------ |
>   | `readDocument(input)`                     | `{ text, format: 'json' \| 'yaml' }` or `{ value }`                    | A `Model`                                                                |
>   | `selectOperations(model, selection)`      | Operations to keep or to drop, and what becomes of schemas left unused | A new `Model`                                                            |
>   | `addProperty(model, response, property)`  | One response of one operation, and a property                          | A new `Model`                                                            |
>   | `addResponse(model, operation, response)` | One operation, and a response at a status it does not have             | A new `Model`                                                            |
>   | `closeObjects(model)`                     | A model as read or edited                                              | A `Model` in which no object's unknown keys are unstated                 |
>   | `writeZod(model)`                         | A closed model                                                         | The text of the Zod module                                               |
>   | `writeTypes(model)`                       | A closed model                                                         | The text of the types module of Appendix B.4                             |
>   | `writeEndpoints(model)`                   | A model                                                                | The endpoint definitions (SPEC-E-1), as data and as the text of a module |
>   | `writeJsonSchema(model)`                  | A closed model                                                         | `JsonSchemas`: every schema, by address                                  |
>   | `alone(schemas, address)`                 | `JsonSchemas`, and one address                                         | One JSON Schema that needs nothing else                                  |
>   | `together(schemas, addresses)`            | `JsonSchemas`, and an address for each name the caller chooses         | Those schemas, with one shared set of definitions                        |
>   | `writeOpenApi(model)`                     | A model                                                                | An OpenAPI 3.2.1 document, as a value                                    |
>
>   A function is exported in the landing that builds it, and never before. `writeOpenApi` is
>   not needed for SPEC-C-1 and lands with the pair of SPEC-C-2 that uses it. A new entry
>   point, or an option on one of these, is an amendment. The command line calls these
>   functions and does nothing to a model or an output that they do not.
>
> - **SPEC-S-2 What every entry point returns.**
>
>   ```ts
>   type Result<T, E> =
>     { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };
>
>   type Outcome<T> = Result<
>     { readonly value: T; readonly report: Report },
>     readonly [Refusal, ...Refusal[]]
>   >;
>   ```
>
>   `Outcome` is the return type of every function in SPEC-S-1. A failed outcome has no value,
>   not even part of one, and holds every refusal that was found, each once. `Report` is
>   SPEC-R-1. A `Refusal` is one of two things:
>
>   - a **located rejection** (section 3), where a document or a model holds what Castr does
>     not read or write;
>   - a **refused request**, where the caller asked for what is not there or cannot be done: an
>     operation, response, media type or address that does not exist, a property or a status
>     that is there already, a response that is no object, a schema that other operations share
>     (with the names of those operations), or a change after which the model would not hold
>     together. It gives the request back, and the place in the model that it reached.
>
>   An entry point throws only for a defect in Castr itself.
>
> - **SPEC-S-3 Reading.** `readDocument` reads one OpenAPI document. Given as a value, the
>   document is checked as strictly as text: `undefined`, a number that is not finite, a value
>   that holds itself and an object that is not plain data are refused where they stand. A
>   place in a document given as a value has no line or column, and says so. `readDocument`
>   checks that the model holds together before it returns it. A reference to another document
>   is refused as `NOT-YET-BUILT`.
>
> - **SPEC-S-4 Addresses.** Every schema that stands at one of these five places has an address,
>   made only of names its source gives:
>
>   | Address                                              | The schema there               |
>   | ---------------------------------------------------- | ------------------------------ |
>   | `components`, component name                         | A named schema                 |
>   | `parameters`, path, method, location, parameter name | What a parameter holds         |
>   | `bodies`, path, method, media type                   | The content of a request       |
>   | `responses`, path, method, status, media type        | The content of a response      |
>   | `headers`, path, method, status, header name         | What a response's header holds |
>
>   The path is the template's own text, and the method is as the document writes it. They are two
>   keys, one inside the other, and are never joined into one text. A path's own parameters are
>   under each operation that does not replace them. Every operation under `paths` has this
>   address, so a consumer needs one rule, and it holds when an `operationId` is added, changed
>   or missing.
>
>   An operation with an `operationId` has a second address: `operations`, the `operationId`, then
>   `parameters`, `bodies`, `responses` or `headers`, and the rest as above. It leads to the same
>   schema and not to a copy. Endpoint definitions give the first address, and the `operationId`
>   beside it.
>
>   The Zod module exports a constant for each first word, an object keyed by the rest of the
>   address. These two are one schema:
>
>   ```ts
>   responses['/lessons/{lesson}'].get['200']['application/json'];
>   operations['getLesson'].responses['200']['application/json'];
>   ```
>
>   JSON Schemas have the same two addresses. Names are always keys, and never become
>   identifiers, so no name is changed and no two names can collide.
>
>   The type of each constant is inferred and keeps the nesting of the schemas: a reader of the
>   type can reach a property, an item or an enum's values. It stops where a schema refers to
>   itself.
>
>   Whether a parameter or a body is required is not in its schema. It is in the endpoint
>   definitions.
>
>   No schema is left out in silence, and no name is invented. Until Castr has built the address
>   of an operation with no `operationId`, such an operation is `NOT-YET-BUILT`: it is work owed
>   and never a lasting refusal. So is a schema in a webhook, or in a shared part that no
>   operation uses, for which this clause gives no address yet.
>
> - **SPEC-S-5 Editing.** The `Model` type is exported, and is read-only data. An edit takes a
>   model and gives a new one, and the one it was given does not change. An operation is named by
>   its `operationId`, or by its path and method. Where a response refers to a schema that has a
>   name, the caller of `addProperty` must say which is meant: refuse; give this response its own
>   copy; or change the named schema, and so every use of it. There is no default. An edited
>   model is written by the same functions, so every output shows the edit.
>
> - **SPEC-S-6 Closing comes before writing.** `closeObjects` supplies the closed reading of
>   SPEC-P-1 and reports where. It is a step of its own because an edit may add an object that
>   states no policy. `writeZod`, `writeTypes` and `writeJsonSchema` refuse a model in which an
>   object states no policy, unless the shapes beside it already account for every key.

## What it replaces

In section 12, this line is removed, and the change log lists `SPEC-N-4` as answered by
SPEC-S-1 to SPEC-S-6, SPEC-R-1 to SPEC-R-3 and SPEC-E-1:

> - **SPEC-N-4** The public surface: the entry points and their input and output types.

In Appendix B.4, the row for `components.schemas` ends:

> whose type is the type Castr exports for that component

It becomes:

> whose type is the type Castr exports for that component, and the only export of it: no second
> name is declared for it

With that, this item leaves B.4's list of what the rows say nothing of, because it cannot
happen:

> - a component whose exported type would take one of the five names (two components
>   whose names project to one identifier are a located rejection already, SPEC-PR-3);

## The consumer's requests

The six requests the Open Curriculum Ecosystem's code makes of this surface:

| Request                                                                          | Answered by                                                                                                                                                               |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Read a document given as a value, with located rejections                     | `readDocument({ value })`                                                                                                                                                 |
| 2. Each Zod schema by component, and by operation, status and media type         | `writeZod`: `components`, `responses`                                                                                                                                     |
| 3. Each parameter and body schema exported separately                            | `writeZod`: `parameters`, `bodies`                                                                                                                                        |
| 4. Endpoint data with description, example, default and bounds of each parameter | `writeEndpoints` for the description. `alone(schemas, address)` for the example, default and bounds, which belong to the schema; the parameter's entry holds that address |
| 5. A public model, operations selected, a property added to a response           | The `Model` type, `selectOperations`, `addProperty`                                                                                                                       |
| 6. JSON Schema 2020-12 by parameter, body and response                           | `writeJsonSchema`, then `alone` or `together`                                                                                                                             |

Its 14 capabilities:

| Capability                                    | Answered by                                                                                                      |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 1. Read a document given as a value           | `readDocument`                                                                                                   |
| 2. The TypeScript module                      | `writeTypes`                                                                                                     |
| 3. Names of the root types                    | No Castr work: B.4 fixes lower case, and the consumer renames on import                                          |
| 4. Zod by component, with nested static types | `writeZod`, `components`                                                                                         |
| 5. Zod by operation, status and media type    | `writeZod`, `responses`                                                                                          |
| 6. Stable names for schemas written in place  | The address by path and method is the name. A table of shorter names is the consumer's                           |
| 7. Endpoint definitions as data               | `writeEndpoints`                                                                                                 |
| 8. Schemas that generated modules can embed   | They import a schema by its address. Nothing is copied as text                                                   |
| 9. JSON Schema for each response and input    | `writeJsonSchema`. `together` is for a tool's input, which has several schemas under one root                    |
| 10. Descriptions, examples, defaults          | In the Zod and the JSON Schema of each address, and in the endpoint definitions for what a parameter itself says |
| 11. The constructs the documents use          | No entry point: the rows of Appendix B                                                                           |
| 12. Other success statuses, headers, bodies   | `headers` and `bodies`; every status in `writeTypes` and `writeEndpoints`                                        |
| 13. Output the same each time                 | Every writer (SPEC-PR-4)                                                                                         |
| 14. Public types in place of `openapi3-ts`    | `Model`, `Endpoint`, and the edits                                                                               |

## Evidence

On Oak's whole v1 document, 206 outermost schemas and 32 operations:

| Part of the surface                   | Test                                                                                                             | Result                                                                                                                                              |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reading, closing, Zod, JSON Schema    | `slice/oak-samples.e2e.test.ts`                                                                                  | 63,103 samples decided as ajv decides them, 0 disagreements in each output                                                                          |
| Types, and their match with Zod       | `slice/oak-types.e2e.test.ts`                                                                                    | The same type at 206 addresses, no `any`, in both modes of `exactOptionalPropertyTypes`. An `openapi-fetch` client compiles and refuses wrong calls |
| Addresses in types, Zod and endpoints | `slice/proof/boundaries.e2e.test.ts`                                                                             | 32 of 32 operations match a separate reading of the raw JSON                                                                                        |
| What has no address is refused        | `slice/write/zod/addresses.integration.test.ts`                                                                  | 4 cases, each with its place in the model                                                                                                           |
| `alone` and `together`                | `slice/write/json-schema/document.unit.test.ts`                                                                  | Each schema stands alone in ajv; two share one set of definitions                                                                                   |
| Editing                               | `slice/edit/edits.e2e.test.ts`                                                                                   | `oakUrl` added to one response changes the four outputs there and nowhere else; selection, added responses and each refusal are tested              |
| Closing before writing                | `slice/oak-returns.e2e.test.ts`, "as JSON Schema of its own, Oak's document is refused until it has been closed" | Refused                                                                                                                                             |
| OpenAPI out                           | `slice/oak-returns.e2e.test.ts`                                                                                  | Oak's document returns with three kinds of difference in notation, and none in meaning                                                              |

**Not shown by anything run:**

- Reading a document given as a value. The prototype reads text only.
- One return type for all. The prototype has three kinds of refusal, reader's, writer's and
  edit's; an edit returns one refusal and not a list; and `alone` and `together` throw when an
  address does not exist. The clause corrects all of these.
- OpenAPI 3.2.1. The prototype writes 3.1, and from a model that has not been closed, so an
  object that states no policy comes back stating none. Whether the product does the same, or
  writes from a closed model, is for the amendment under which `writeOpenApi` lands.
- A Zod schema that refers to itself. The writer refuses it today, so the sentence on where
  static nesting stops is a design and not a result.
- The address by path and method. The prototype files every operation under its `operationId`,
  and refuses one that has none. Of 14 real documents read whole, 6 met that refusal. Oak's
  document has an `operationId` everywhere, so its 206 addresses were shown in that form alone.

## If the answer is no

There is nothing for a consumer to build against: the public entry cannot be written, the
consumer's rehearsal has no functions to call, and the old entry points cannot be replaced.
If the address by path and method is refused, a valid document whose operations have no
`operationId` cannot be written as Zod, and adding the address later changes what consumers
import. If only public editing is refused, the consumer goes on changing the raw OpenAPI document
before Castr reads it, and so keeps a source of OpenAPI handling outside Castr. If only
address keys are refused, each schema written in place needs an invented name, and SPEC-C-2
says "names are never invented".

## The owner's words it rests on

- "Castr is about schemas for data transmission and reception, not just any description of
  shape" (19 December 2026). No entry point reads TypeScript.
- "Generally please remain strict, no string manipulation for compilation-decompilation"
  (19 December 2026). A consumer imports a schema and is never given its text to rework.
- Zod to OpenAPI is in the current plan (19 December 2026). The surface leaves room for it: its
  entry point is added by the amendment that answers SPEC-N-3.
