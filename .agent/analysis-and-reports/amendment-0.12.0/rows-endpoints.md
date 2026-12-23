# Rows for a document's structure, in Zod and the endpoint definitions

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

Clause: SPEC-N-5, for Appendix B. These rows answer the 26 constructs that `rows-gap.md` lists
under "Document structure", in two columns each: 52 gaps. The TypeScript column of the same
constructs is in Appendix B.4 already.

Test names are files under `lib/tests-picture/design/slice/` on the branch
`design/model-prototype`, run on 19 December 2026 at commit `9683f1cb`.

## New text

Ready to paste, as a subsection after B.4.

> ### OpenAPI 3.1 and 3.2 to Zod and endpoint definitions: the document's structure
>
> The rows have the names of B.4, which holds the TypeScript column. "The schema of `S`" is what
> Castr writes for the schema `S` by the rows for a schema.
>
> The Zod module exports six constants: `components`, `parameters`, `bodies`, `responses`,
> `headers` and `operations`. They hold schemas at the addresses of SPEC-S-4, and say nothing
> else of a call. The endpoint definitions are the data of SPEC-E-1, one `Endpoint` for each
> operation. They hold everything else of a call, and the address of each schema.
>
> In the table, `[path][method]` is the path template's own text and then the method, as two
> keys. Whatever is at `parameters[path][method]`, and likewise for `bodies`, `responses` and
> `headers`, is also at `operations[operationId].parameters` where the operation has an
> `operationId`. It is the same schema and not a copy.
>
> | Row                                                            | Zod                                                                                                                                                                                            | Endpoint definitions                                                                                                                                                                                |
> | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
> | `openapi`                                                      | Read: nothing is written                                                                                                                                                                       | Read: nothing is written                                                                                                                                                                            |
> | `paths`, an entry keyed by a path template                     | Carried as structure: a key of `parameters`, `bodies`, `responses` and `headers`, which is the template's own text                                                                             | Carried as structure: `path`, the template's own text, and `parts`, the same read into `{ part: 'text', text }` and `{ part: 'variable', name }`, in the `Endpoint` of every operation of the path  |
> | A path item's operation under `get` or `post`                  | Carried as structure: a key under the path in each of those four constants, which is the method in lower case. It is there when nothing is under it                                            | Carried as structure: one `Endpoint`, whose `method` is the method in lower case                                                                                                                    |
> | `operationId`                                                  | Carried as structure: a key of `operations`, holding the operation's `parameters`, `bodies`, `responses` and `headers`                                                                         | Carried as structure: `name`                                                                                                                                                                        |
> | A parameter's `name` and `in`, where `in` is `query` or `path` | Carried as structure: `parameters[path][method][in][name]`. A location with no parameter has no key, and an operation with no parameter has an empty object                                    | Carried as structure: one entry of `parameters`, with `name` and `in`. An operation with no parameter has an empty list                                                                             |
> | A parameter's `required`                                       | Outside the target: a schema says which values are accepted, and not whether one must be sent. The endpoint definitions hold it                                                                | Carried: the entry's `required`, `true` or `false`. It is `false` where the source does not state it                                                                                                |
> | A parameter's `schema: S`                                      | Carried: the schema of `S` at `parameters[path][method][in][name]`                                                                                                                             | By companion (Zod): the entry's `schema` is the address `['parameters', path, method, in, name]`                                                                                                    |
> | `requestBody`, and its `required`                              | Its content is carried as structure: `bodies[path][method]`, an empty object for an operation with no `requestBody`. Its `required` is outside the target, as a parameter's is                 | Carried: `body`, holding `required` and `content`. `required` is `false` where the source does not state it. An operation with no `requestBody` has no `body`                                       |
> | `content`, an entry keyed by a media type                      | Carried as structure: a key that is the media type, in `bodies[path][method]` or `responses[path][method][status]`                                                                             | Carried as structure: one entry of `content`, with `mediaType`                                                                                                                                      |
> | A media type's `schema: S`                                     | Carried: the schema of `S` at `bodies[path][method][mediaType]` or `responses[path][method][status][mediaType]`. Where `S` refers to a component, it is the schema of `components` and no copy | By companion (Zod): the entry's `schema` is the address `['bodies', path, method, mediaType]` or `['responses', path, method, status, mediaType]`                                                   |
> | `responses`, an entry keyed by an exact status code            | Carried as structure: a key of `responses[path][method]` and of `headers[path][method]`, which is the code as text. It is there when nothing is under it                                       | Carried as structure: one entry of `responses`, whose `status` is the code as text                                                                                                                  |
> | A response's `content`                                         | Carried as structure: what is under `responses[path][method][status]`, an empty object for a response with no `content`                                                                        | Carried as structure: the response's `content`, an empty list for a response with none                                                                                                              |
> | A response's `headers`, an entry keyed by a header's name      | Carried as structure: `headers[path][method][status][name]`. A response with none has an empty object there                                                                                    | Carried as structure: one entry of the response's `headers`, with `name`. A response with none has an empty list                                                                                    |
> | A response header's `schema: S`                                | Carried: the schema of `S` at `headers[path][method][status][name]`                                                                                                                            | By companion (Zod): the entry's `schema` is the address `['headers', path, method, status, name]`                                                                                                   |
> | `components.schemas`, an entry keyed by a component name       | Carried as structure: `components[name]`, the schema of the component                                                                                                                          | Outside the target: an endpoint is one operation, and gives the address where the operation uses a schema. It does not say that the schema there is a component. Zod's `components` holds the names |
>
> An entry of `parameters` or of a response's `headers` also has `style`, `explode` and
> `reserved`. Where the source states none of the three, they are `form`, `true` and `false` for
> a parameter in `query`, and `simple`, `false` and `false` for a parameter in `path` and for a
> header.
>
> The checks that the model holds what a column puts outside the target are the ones that find
> it in the other outputs: `required` in TypeScript and the endpoint definitions, and a
> component's name in Zod and TypeScript.

## What it replaces

Nothing. B.4 keeps its rows. Its opening sentence, "These rows class the TypeScript column only",
stays true.

## Evidence

Oak's v1 document has 32 operations (31 `get`, 1 `post`), each with an `operationId`; 77
parameters (30 in `path`, 47 in `query`), 32 of them `required: true` and 45 silent; 1 request
body; 125 responses, of which 124 have content and 1 has a header; and 3 named schemas.

Three results in `proof/boundaries.e2e.test.ts` stand behind most rows:

- **Same.** "are the same in every output, for each of its 32 operations": 32 of 32 in Zod and
  in the endpoint definitions, against a reading of the raw JSON that uses none of Castr's reader.
- **Said.** "are these, over all the operations that have one": one fact of the raw reading is
  changed at a time, and the outputs that then differ are the ones that state it.
- **Broken.** Seven deliberate faults in the model, each seen in the outputs that state the fact.

| Row                        | Zod                                                                                                                                                                                                  | Endpoint definitions                                                                                                                                            |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `openapi`                  | `read/boundary.unit.test.ts`, "with the version of its source in the record, and not in what it says": 3.1.0 and 3.1.1 give one model                                                                | The same test                                                                                                                                                   |
| `paths`, an entry          | Same; Said, "its path", 32                                                                                                                                                                           | Same, with the variables in `parts`; Said, 32                                                                                                                   |
| An operation               | Same; Said, "its method", 32; Broken, "where a method is another"                                                                                                                                    | The same three                                                                                                                                                  |
| `operationId`              | Same; Said, "its name", 32. `write/zod/addresses.integration.test.ts`, "by a name lead to what is at the path and method, and to no copy of it"                                                      | Same; Said, 32                                                                                                                                                  |
| A parameter's name and in  | Same; Said, "where a parameter is" and "a parameter's name", 27 operations each                                                                                                                      | The same                                                                                                                                                        |
| A parameter's `required`   | Said, "whether a parameter is required": TypeScript and the endpoint definitions state it, and Zod does not                                                                                          | Said; Broken, "where a required parameter is made optional"                                                                                                     |
| A parameter's schema       | `oak-samples.e2e.test.ts`, "decides every sample as Ajv does by the raw document": 77 schemas, each at its address, 0 disagreements                                                                  | No evidence for the field `schema`: see below                                                                                                                   |
| `requestBody`              | Same; Said, "whether a body is required": TypeScript and the endpoint definitions, not Zod                                                                                                           | Said, 1; Broken, "where a required body is made optional"                                                                                                       |
| `content`, an entry        | Same; Said, "a body's media type", 1, and "a response's media type", 32                                                                                                                              | The same for the media type. No evidence for the form of the entry: see below                                                                                   |
| A media type's schema      | `oak-samples.e2e.test.ts`, the same test: 1 body and 124 responses, 0 disagreements. Said, "the schema a body names", 1, and "the schema a response names", 32: 93 responses hold a component itself | No evidence for the field `schema`: see below                                                                                                                   |
| `responses`, an entry      | Same; Said, "a status", 32; Broken, "where a redirect and a refusal are swapped"                                                                                                                     | The same three                                                                                                                                                  |
| A response's `content`     | Same: the `302` has nothing under it                                                                                                                                                                 | Same: the `302` has an empty list                                                                                                                               |
| A response's `headers`     | Same; Said, "a header's name", 1                                                                                                                                                                     | The same                                                                                                                                                        |
| A header's schema          | `oak-samples.e2e.test.ts`, the same test: 1 schema, 0 disagreements                                                                                                                                  | No evidence for the field `schema`: see below                                                                                                                   |
| `components.schemas`       | `oak-samples.e2e.test.ts`, the same test: 3 schemas, 0 disagreements                                                                                                                                 | Said, "the schema a response names": Zod and TypeScript state it, and the endpoint definitions do not                                                           |
| `style` and its companions | Said, "the style of a parameter" and the two beside it: only the endpoint definitions state them                                                                                                     | Same; Said, 27, and "the style of a header", 1. The raw reading fills in what the source leaves out by its own list, and the values in the output agree with it |

**No evidence, in the endpoint column:**

- **The field `schema`, in three rows** (a parameter's, a media type's and a header's schema). The
  prototype's endpoints have no such field. What is missing is the field itself, and a test that
  each address it gives leads to a schema in the Zod module. Every part of each address is there
  as data and is tested, and the Zod addresses made of those parts are tested.
- **The entry of `content` as an object with `mediaType`.** The prototype writes the media type
  alone, as in `content: ['application/json']`. The values are tested. The form is not.

**Not shown by Oak's document:**

- A `required: false` that a source states. Oak only states `true` or is silent.
- A media type with parameters. For `a/b; c="d"` the prototype's key is `a/b;c=d` and not the
  source's own text (`write/zod/addresses.integration.test.ts`, "are those its source gives, each
  with its own schema").

## What the evidence contradicts

- **`surface.md`, "Not shown by anything run", its last item**, says the prototype files every
  operation under its `operationId` and refuses one that has none. At `9683f1cb` the address is by
  path and method, the `operationId` is the second address, and two real documents with no
  `operationId` are converted whole (`no-operation-id.e2e.test.ts`). The item is to be removed,
  with the sentence of SPEC-S-4 that calls such an operation `NOT-YET-BUILT` until it is built.
- **SPEC-S-4** says an address is "made only of names its source gives", and B.4 keys `content` by
  "the media type's own text". The key `a/b;c=d` above is neither. One of the two has to change.
- **SPEC-E-1** makes an operation's own servers a `NOT-YET-BUILT` rejection, and `Endpoint` has no
  field for any server. The prototype writes `servers` in every endpoint: the operation's, or its
  path's, or the document's. Oak's document states one, for the whole API.
- **SPEC-E-1** always has `responses`. The prototype leaves it out for an operation that states
  none, so that this is not confused with an empty list. Oak's document has no such operation.
- **SPEC-E-1** lists `['components', component]` as an address, but no field of `Endpoint` ever
  holds it: each `schema` there is the address where the operation uses the schema.

## If the answer is no

Appendix B would say what Castr writes for an operation in TypeScript only. A consumer could not
tell from the specification where a schema stands in the Zod module, and nothing could check an
endpoint definition against it. The proof of SPEC-C-1 has no row to be held to for 52 of the 256
gaps in Oak's document.

If only "outside the target" is refused for `required`, the Zod module has to say it in some other
way, and its constants could then no longer hold schemas alone.

## The owner's words it rests on

- "Castr is about schemas for data transmission and reception, not just any description of
  shape" (19 December 2026).
- "Generally please remain strict, no string manipulation for compilation-decompilation"
  (19 December 2026). A path and a method are two keys, and are never joined into one text.
