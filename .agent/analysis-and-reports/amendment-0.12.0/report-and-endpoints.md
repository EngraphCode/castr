# The run's report, and the endpoint definitions

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

Clauses: SPEC-R-1 to SPEC-R-3 and SPEC-E-1 (new); the reporting parts of SPEC-P-1, SPEC-P-6,
SPEC-P-7 and SPEC-P-8; SPEC-PR-8, which gains one sentence. With SPEC-S-1 to SPEC-S-6 (in
`surface.md`) they answer SPEC-N-4.

Test names are files under `lib/tests-picture/design/` on the branch `design/model-prototype`.

## What is decided

1. The report is **data**, returned with every result. Castr prints nothing; the command line
   words it.
2. There is a **closed list of nine kinds of entry**, one for each thing the specification, with
   this amendment, says Castr reports.
3. **Endpoint definitions are one public type**, plain data. Castr writes it, and can later be
   given it. It holds everything said of a call but the schemas, and the address of each schema.

## New text: the report

Ready to paste, in the subsection "The public surface", after SPEC-S-6.

> - **SPEC-R-1 The run's report.** Every successful outcome carries a report: a list of entries,
>   empty where there is nothing to say. An entry is one of these nine and no other:
>
>   | Entry            | Clause    | Given by                    | Holds, beside its place                     |
>   | ---------------- | --------- | --------------------------- | ------------------------------------------- |
>   | `closed`         | SPEC-P-1  | `closeObjects`              | Nothing more: the place is the object       |
>   | `default`        | SPEC-P-6  | `readDocument`, and edits   | The default's value, and what it would fill |
>   | `unknown-format` | SPEC-P-3  | `readDocument`, and edits   | The `format` value, which refuses nothing   |
>   | `no-value`       | SPEC-PR-7 | `readDocument`, and edits   | The constraints that conflict               |
>   | `integer-limit`  | SPEC-P-9  | `writeZod` and `writeTypes` | Nothing more: the place is the schema       |
>   | `decimal-limit`  | SPEC-P-9  | `writeZod` and `writeTypes` | No place: it concerns the whole output      |
>   | `format-limit`   | SPEC-P-3  | `writeJsonSchema`           | No place: it concerns the whole output      |
>   | `proto-limit`    | SPEC-P-7  | `writeZod`                  | No place: it concerns the whole output      |
>   | `uri-limit`      | SPEC-P-8  | `writeZod`                  | No place: it concerns the whole output      |
>
>   Each entry also says what Castr did and why. Those two sentences are fixed for each kind, and
>   no fact is joined into them: every fact is in a field of its own (SPEC-AR-3). A program reads
>   the kind and the fields. A person reads what the command line makes of them. A new kind of
>   entry is an amendment. A report never holds a refusal: what is refused is in the failed
>   outcome.
>
>   ```ts
>   type Report = readonly ReportEntry[];
>
>   interface Told {
>     readonly did: string;
>     readonly why: string;
>   }
>
>   type ReportEntry = Told &
>     (
>       | { readonly entry: 'closed'; readonly clause: 'SPEC-P-1'; readonly at: Place }
>       | {
>           readonly entry: 'default';
>           readonly clause: 'SPEC-P-6';
>           readonly at: Place;
>           readonly value: Constant;
>           readonly fills: Filled;
>         }
>       | {
>           readonly entry: 'unknown-format';
>           readonly clause: 'SPEC-P-3';
>           readonly at: Place;
>           readonly format: string;
>         }
>       | { readonly entry: 'integer-limit'; readonly clause: 'SPEC-P-9'; readonly at: Place }
>       | { readonly entry: 'decimal-limit'; readonly clause: 'SPEC-P-9' }
>       | { readonly entry: 'format-limit'; readonly clause: 'SPEC-P-3' }
>       | { readonly entry: 'proto-limit'; readonly clause: 'SPEC-P-7' }
>       | { readonly entry: 'uri-limit'; readonly clause: 'SPEC-P-8' }
>       | {
>           readonly entry: 'no-value';
>           readonly clause: 'SPEC-PR-7';
>           readonly at: Place;
>           readonly conflicting: readonly Place[];
>         }
>     );
>
>   /** What a default would fill, if anything that has a name. */
>   type Filled =
>     | { readonly by: 'property'; readonly name: string }
>     | { readonly by: 'parameter'; readonly in: string; readonly name: string }
>     | { readonly by: 'header'; readonly name: string }
>     | { readonly by: 'nothing named' };
>   ```
>
> - **SPEC-R-2 Places.** A place is what a person needs to find the thing. Report entries and
>   located rejections use the same type.
>
>   ```ts
>   interface Place {
>     /** The definition in the model, and the steps within it. None while a source is read. */
>     readonly model?: { readonly definition: DefinitionId; readonly steps: readonly Step[] };
>     /** Where the source states it. An edit is not in any source, and says so. */
>     readonly source:
>       | {
>           readonly pointer: readonly string[];
>           readonly where: { readonly line: number; readonly column: number } | 'given as a value';
>         }
>       | 'made by an edit';
>   }
>   ```
>
>   `pointer` is a JSON Pointer's decoded tokens, the root being none. A refusal made while
>   reading has no model yet, and gives `source` alone. A writer holds no source text, so the
>   model's record keeps the source place of each definition and shape, and no meaning depends on
>   that record.
>
> - **SPEC-R-3 A located rejection, as data.** It has a `kind` (section 3), a `place`, the
>   construct, and `why`, a fixed sentence with no fact joined into it. `NOT-READ` adds which of
>   the cases of SPEC-FV-1 holds, and the reader's name. `NOT-YET-BUILT` adds the capability it
>   waits for. That kind and `UNEXPRESSIBLE` add the format read and, once a writer is at work,
>   the format being written.

## New text: the clauses that ask for a report

**SPEC-PR-8** keeps its text and gains a last sentence:

> The entries are the closed list of SPEC-R-1.

**SPEC-P-1** is rewritten whole in `closure-and-proof.md`. Its _Reporting_ item is the `closed`
entry, and an object left as it stands has none. **SPEC-P-9** is in `vocabulary.md`.
**SPEC-P-3** changes in two files: `vocabulary.md` asks for `unknown-format`, and
`capability-and-home.md` for `format-limit`, which says that `format` is not asserted in a schema
embedded for a consumer, unless its validator is told to assert it. If the owner leaves SPEC-P-9 for a later version, its two entries go with it.

**SPEC-P-6**, its sentence on reporting becomes:

> Every such `default` is reported in the run's report as a `default` entry, a warning that gives
> its location, its value and what it would fill: a property, a parameter or a header, by name,
> or nothing that has a name. The consuming application can then resolve it.

It replaces:

> Every such `default` is reported in the run's report as a warning that names its location, its
> value and the property it would fill, so the consuming application can resolve it.

**SPEC-P-7**, its last words become:

> and the report of every run that writes Zod states the limit once.

They replace:

> and every run's report states the limit once.

**SPEC-P-8** is rewritten in `closure-and-proof.md`. One `uri-limit` entry states both of its
limits, in the report of every run that writes Zod.

Two of these change what the owner approved, so they are said plainly here. SPEC-P-6 speaks only
of a property, and all 18 defaults in Oak's document are on parameters, none on a property.
SPEC-P-7 and SPEC-P-8 are limits of the Zod that Castr writes, so a run that writes no Zod does
not have them.

## New text: the endpoint definitions

Ready to paste, after SPEC-R-3.

> - **SPEC-E-1 Endpoint definitions.** An endpoint definition is plain data: all that a document
>   says of one operation, but for its schemas, and the address of each schema (SPEC-S-4).
>   `writeEndpoints` gives one for each operation, in the document's order, as a value. It also
>   gives the text of a module that exports the same value as `endpoints`, typed so that every
>   fact is its own literal type.
>
>   ```ts
>   interface Endpoint {
>     readonly method: string;
>     /** The path's own template, and the same template read into text and variables. */
>     readonly path: string;
>     readonly parts: readonly TemplatePart[];
>     /** The `operationId`, where there is one. */
>     readonly name?: string;
>     readonly summary?: string;
>     readonly description?: string;
>     readonly tags: readonly string[];
>     readonly deprecated: boolean;
>     /** Its own, and those of its path that it does not replace. */
>     readonly parameters: readonly EndpointParameter[];
>     readonly body?: {
>       readonly required: boolean;
>       readonly description?: string;
>       readonly content: readonly EndpointContent[];
>     };
>     readonly responses: readonly {
>       /** A code, one of `1XX` to `5XX`, or `default`. */
>       readonly status: string;
>       readonly description?: string;
>       readonly content: readonly EndpointContent[];
>       readonly headers: readonly EndpointHeader[];
>     }[];
>     /** Any one of these lets a caller in, and each needs every scheme in it. */
>     readonly security: readonly (readonly {
>       readonly scheme: string;
>       readonly asks: readonly string[];
>     }[])[];
>   }
>
>   interface EndpointHeader {
>     readonly name: string;
>     readonly required: boolean;
>     readonly description?: string;
>     readonly deprecated: boolean;
>     /** How its value is written as text. */
>     readonly style: string;
>     readonly explode: boolean;
>     readonly reserved: boolean;
>     readonly schema: SchemaAddress;
>   }
>
>   interface EndpointParameter extends EndpointHeader {
>     readonly in: 'query' | 'header' | 'path' | 'cookie';
>   }
>
>   interface EndpointContent {
>     readonly mediaType: string;
>     readonly schema: SchemaAddress;
>   }
>
>   type SchemaAddress =
>     | readonly ['components', component: string]
>     | readonly ['parameters', path: string, method: string, location: string, name: string]
>     | readonly ['bodies', path: string, method: string, mediaType: string]
>     | readonly ['responses', path: string, method: string, status: string, mediaType: string]
>     | readonly ['headers', path: string, method: string, status: string, name: string];
>   ```
>
>   `style`, `explode`, `reserved`, `required` and `security` are always stated, as the format's
>   text says where the document is silent. An operation's `security` is the document's where the
>   operation states none. A fact of the operation with no field here, such as servers, links,
>   callbacks or a parameter's own examples, is a `NOT-YET-BUILT` rejection, and is never left
>   out in silence.
>
>   The address is always the one by path and method, so it is there for an operation with no
>   `operationId`. With `name`, a consumer can make the second address of SPEC-S-4.
>
>   What a schema says is not repeated here: an example, a default and a bound are in the schema
>   at the address given.
>
>   The type works in both directions. When Castr is given endpoints, each `schema` names a
>   schema of the module given with them, and `path` and `parts` must agree. The amendment that
>   answers SPEC-N-3 says how they are given.

SPEC-C-1 asks for "the endpoint definitions" and does not say what they are. It keeps its text.

## Evidence

| Claim                                                   | Test                                                                                                                | Result                                                                                  |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Supplied closures can be listed, with a place           | `slice/oak-samples.e2e.test.ts`, "are those the raw text needs: of 17 objects with no policy, 16 stand as they are" | 1 listed, the request body, at the place an independent look at the raw text finds      |
| Nothing else needs listing                              | `slice/close.e2e.test.ts`, "stands as it is or is closed, and no more, over the whole of Oak"                       | 16 stand as they are                                                                    |
| The `uri` limit is real and is only Zod's               | `slice/oak-samples.e2e.test.ts`, "the known limit of `uri`"                                                         | At all 5 places where Oak has one, Zod differs from ajv and the JSON Schema does not    |
| Reading gives line, column and pointer                  | `slice/read/source.unit.test.ts`                                                                                    | Tested for JSON and YAML                                                                |
| Endpoint data matches the source                        | `slice/proof/boundaries.e2e.test.ts`                                                                                | 32 of 32 operations: method, path, parameters, media types, statuses, headers, security |
| The data and the module are the same, each fact literal | `slice/write/endpoints/module.unit.test.ts`                                                                         | Passes, and a wrong method does not compile                                             |
| What would change a call and has no field is refused    | The same file, "refuse what would change a call and is not built"                                                   | Passes                                                                                  |
| A template that is not its parts is found               | `root.unit.test.ts`                                                                                                 | Passes for servers; the same function checks paths                                      |

Counted in Oak's v1 document (1.1.1): 18 defaults, all in the schemas of parameters. All 77
parameters have a description of their own. Seven of their schemas have none, and three more say
something different, so the schema's description cannot stand for the parameter's.

**Not shown by anything run:**

- The report itself. Only the list of closures exists. No code gives an entry of any other kind.
- Finding a shape that no value satisfies. SPEC-PR-7 already asks for it. This draft says only
  what the entry holds.
- A source place on a writer's refusal or a closure. The prototype gives the place in the model
  alone, and its record keeps no source places. The model's clauses (SPEC-N-1) have to add them.
- The fields `summary`, `description`, `tags`, `deprecated` and `schema` of an endpoint. The
  prototype leaves out the first four in silence, which SPEC-PR-2 does not allow, and lets a
  reader work out the fifth.
- Endpoints given and not written. Nothing has read this type back.

## If the answer is no

- **The report.** SPEC-P-1, SPEC-P-6, SPEC-P-7 and SPEC-P-8 already require one. Without its
  shape, Castr cannot meet them, and a consumer cannot find the 18 defaults that Castr
  deliberately does not fill in.
- **The endpoint definitions.** SPEC-C-1 stays short of one of its three products. The consumer
  keeps its own reading of the OpenAPI document for every operation list and tool description.
  Zod to OpenAPI would need a second type for the same facts.

## The owner's words it rests on

- "Where appropriate make sure that logging is explicit and informative, and make sure that we
  respect \"strict, everywhere, all the time\"" (2 November 2026, SPEC-PR-8).
- "Confirm, and the logging must be explicit and informative" (2 November 2026, SPEC-PR-7).
- "Annotation only, but with clear warning logging to support resolution in the consuming app"
  (2 November 2026, SPEC-P-6).
- "No strings refers to the compiler/decompiler/ and associated state and systems, not to the
  logger, loggers use strings" (2 November 2026, SPEC-AR-3). The words in an entry are for a
  person.
