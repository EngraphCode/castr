# Strings: what may read text, what may print it, and what is kept as text

Clause: **SPEC-AR-3**, with a new **Appendix C** that it names.

In short: Castr reads text only in named parsers, and prints text only in named printers that
are the exact reverse of those parsers. Thirty-eight strings in the model hold text in some
published grammar, each listed here with its reason. Everything else that works on text is a
fault, and a check holds the count of those at zero.

## 1. SPEC-AR-3: new text

The owner's two quotations at the head of the clause stay as they are. The last paragraph is
replaced by this:

> Source code is read through syntax trees and the type checker: every recognition is made from
> a resolved symbol or type, never from a node's text. Generated code is built as syntax-tree
> nodes and printed by the compiler's printer; data formats are built as values and serialised
> once at the edge. No writer assembles target syntax as text and no model value holds rendered
> output.
>
> String manipulation is reading characters to find meaning (prefix checks, splitting,
> searching, regular expressions) or building output by joining text. Comparing a whole value
> with a typed constant is not. The compiler and decompiler (every parser and reader, the model,
> every writer and generator) and their associated state and systems do no string manipulation,
> with these exceptions and no others:
>
> 1. **A named parser.** A string whose grammar a specification defines is read once, at the
>    boundary, by the one parser for that grammar, and the result is data. Appendix C.1 names
>    each.
> 2. **A named printer that is the exact reverse of a named parser.** Where a target's own
>    notation is text in such a grammar, one printer writes it. Exact reverse means that its
>    parser reads everything it prints back to the same value, and that a value it cannot print
>    is a located rejection. Appendix C.2 names each with its parser.
> 3. **A string kept as text.** The model keeps a string in such a grammar only where Appendix
>    C.3 names it and says why. No part of Castr but a parser of C.1 reads its characters.
> 4. **The words of a program fault.** A state that cannot arise unless Castr itself is wrong
>    stops the run with an error. Its words are made only in the helper Appendix C.4 names.
>
> A located rejection, a warning and an entry in the run report are data: which construct, where,
> and which facts. None is assembled as text, and none is recognised by its words. Logging is
> outside this rule; the owner, 2 November 2026: "No strings refers to the compiler/decompiler/
> and associated state and systems, not to the logger, loggers use strings".
>
> A check that reads types, and not only the names of methods, bans string manipulation
> everywhere outside the files of Appendix C.1, C.2 and C.4, and fails above zero. Where string
> manipulation seems unavoidable anywhere else, the work stops and asks the owner why it is
> needed (SPEC-I-1). An entry joins Appendix C only by amendment.

## 2. Appendix C: new text

### C.1 Named parsers: the only files that read characters

> | Parser             | Grammar                                                                                                                                             | What it gives                                                 |
> | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
> | Source text        | JSON (RFC 8259) and YAML 1.2, read by `JSON.parse` and `js-yaml`. Castr's own file reads only line ends, to turn an offset into a line and a column | A tree of values, each with its place                         |
> | Number             | A JSON number (RFC 8259, section 6)                                                                                                                 | An exact coefficient and power of ten, never through a double |
> | Reference          | A URI reference (RFC 3986), percent escapes included, and the JSON Pointer (RFC 6901) its fragment may hold                                         | The document named, and the steps to the target               |
> | Template           | A path or a server address with variables in braces (OpenAPI 3.1.2, sections 4.8.5 and 4.8.8)                                                       | Its fixed texts and its variables, in order                   |
> | OpenAPI version    | The pattern the publisher's schema gives the `openapi` field (SPEC-FV-1)                                                                            | The version line                                              |
> | Response key       | `100` to `599`, `1XX` to `5XX`, `default`, each compared whole                                                                                      | A code, a class or the rest                                   |
> | Header name        | A token (RFC 9110, section 5.6.2)                                                                                                                   | The name, and the form in which two names are compared        |
> | Media type         | RFC 9110, section 8.3.1                                                                                                                             | Type, subtype and parameters                                  |
> | Runtime expression | OpenAPI 3.1.2, section 4.8.20, "Runtime Expressions", in links and callbacks                                                                        | What is read at run time, and the fixed texts between         |
>
> A name that Castr itself chose for generated code is checked to be an identifier by the
> TypeScript compiler's own scanner. No name from a source becomes an identifier.

### C.2 Named printers: the only files that make text

> | Printer                                          | Reverse of                                      | Where it is used                                                                          |
> | ------------------------------------------------ | ----------------------------------------------- | ----------------------------------------------------------------------------------------- |
> | Reference, such as `#/components/schemas/Lesson` | Reference                                       | JSON Schema and OpenAPI. The standards define a reference as text, so no tree form exists |
> | Response key, such as `404` or `4XX`             | Response key                                    | OpenAPI, the TypeScript types, the addresses of schemas, and the endpoint data            |
> | Number                                           | Number                                          | The decimal text of an exact number, which the language then reads as the nearest double  |
> | Place in a list, such as the `0` of `/items/0`   | Reference (RFC 6901, section 4: an array index) | The steps of a place                                                                      |
>
> The compiler's printer, for code, and `JSON.stringify`, for a finished value, run once at the
> edge. They belong to the language and are not on this list.

### C.3 Strings the model keeps as text

Thirty-eight, in seven classes.

> **Addresses nobody here follows** (15): a URI or URI reference (RFC 3986). A person or a client follows it. Castr never resolves it and never looks inside it.
>
> - `Api.contact.url`: an address
> - `Api.licence.held.url`: an address
> - `Api.terms`: an address
> - `Example.value.url`: an address
> - `Flow.refresh`: an address
> - `Link.url`: an address
> - `Scheme.by.authorisationCode.authorise`: an address
> - `Scheme.by.authorisationCode.token`: an address
> - `Scheme.by.clientCredentials.token`: an address
> - `Scheme.by.deviceAuthorisation.device`: an address
> - `Scheme.by.deviceAuthorisation.token`: an address
> - `Scheme.by.discovery`: an address
> - `Scheme.by.implicit.authorise`: an address
> - `Scheme.by.metadata`: an address
> - `Scheme.by.password.token`: an address
>
> **HTTP names** (9): a token (RFC 9110, 5.6.2). A token is one piece with no parts, so there is nothing to parse it into.
>
> - `Encoding.headers`: the headers of one part of a body, by name
> - `MediaRange.parameters`: the parameters of a media type, by name
> - `MediaRange.subtype`: the subtype of a media type, or `*`
> - `MediaRange.type`: the type of a media type, or `*`
> - `Method[other].token`: an HTTP method the formats do not name, as it is sent
> - `Response.headers`: the headers of a response, by name
> - `Runtime.part.name`: the name of a header, or of a query or path parameter, read at run time
> - `Scheme.by.name`: the name of a key, or of an HTTP authentication scheme
> - `Step[header].name`: the name of a header
>
> **Names by which a thing is identified** (6): an anchor (JSON Schema Core 8.2.2), a URI (RFC 3986) or a component name (OpenAPI 3.1.2, 4.8.7.1). It is only ever compared whole with another such name. The reference parser has already resolved what it needed from it.
>
> - `Definition.aliases`: the names a source gave a definition: a key, an anchor, an identifier
> - `PartDefinition.aliases`: the names a source gave a part: a key under which it is filed
> - `Resource.dynamicAnchors`: the dynamic anchors a resource declares
> - `ResourceId.resource`: the identifier of a resource
> - `Shape[reference-in-scope].anchor`: the dynamic anchor a reference in scope looks for
> - `Step[part].name`: the name a part of a description is filed under
>
> **A text kept beside its parts** (3): a server URL or a path with variables in braces, or a media type. Its parts stand beside it, and a writer gives back the text the source had. For a server and a path, `faultsIn` reads the text again with the same parser and reports one that does not give the parts beside it. For a media type nothing checks this yet.
>
> - `Server.template`: the own text of a server's address, whose parts are beside it
>   (OpenAPI 3.1.2, 4.8.5)
> - `RootApi.paths.template`: the own text of a path, whose parts are beside it (OpenAPI 3.1.2,
>   4.8.8)
> - `RootContent.text`: the own text of a media type, whose parts are beside it (RFC 9110, 8.3.1)
>
> **What the source wrote, for the record** (2): a URI reference, or an OpenAPI version. It says what the source said. No meaning is read from it again.
>
> - `Boundaries.record.version`: the version of its format a source says it is in
> - `Written.as`: a reference as its source wrote it, in the record and never read again
>
> **Regular expressions** (1): ECMA-262. The regular-expression engine that runs it is its parser. Castr moves it whole and never edits it.
>
> - `Pattern.source`: a regular expression
>
> **Texts in a grammar Castr does not need** (2): an email address (RFC 5322), an SPDX licence expression. It is said of the API to a person. No output depends on what is inside it.
>
> - `Api.contact.email`: an address to write to
> - `Api.licence.held.spdx`: a licence, by its identifier
>
> The model's other strings are in no grammar, so there is nothing in them to parse.
>
> **Words for a person** (17):
> `Api.contact.name`, `Api.licence.name`, `Api.title`, `Body.description`, `Carrier.description`,
> `Follow.description`, `Link.description`, `Said.description`, `Said.title`,
> `Scheme.by.bearerFormat`, `Scheme.description`, `Server.description`, `Server.name`,
> `Server.variables.description`, `Tag.kind`, `Words.description`, `Words.summary`.
>
> **Names and values a document states** (49). Any string is one:
> `Api.extensions`, `Api.version`, `Api.webhooks`, `Body.extensions`, `Callback.calls.to`,
> `Callback.extensions`, `Carrier.examples`, `Carrier.extensions`, `Constant[object].members`,
> `Constant[string].value`, `Edge.target.name`, `Encoding.extensions`, `Encodings[name].names`,
> `Example.extensions`, `Example.value.text`, `Flow.scopes`, `Follow.extensions`,
> `Follow.parameters.name`, `Media.examples`, `Media.extensions`, `ObjectPart.fields`,
> `ObjectPart.required`, `Operation.callbacks`, `Operation.extensions`, `Operation.name`,
> `Parameter.name`, `Passed[text].parts`, `PathItem.extensions`, `Requirement.asks`,
> `Response.extensions`, `Response.follows`, `Runtime.part.steps`, `Scheme.extensions`,
> `Server.extensions`, `Server.variables`, `Server.variables.allowed`, `Server.variables.default`,
> `Step[data].path`, `Step[field].name`, `Step[named].name`, `Tag.extensions`, `Tag.name`,
> `TemplatePart[text].text`, `TemplatePart[variable].name`, `Step[callback].name`,
> `Step[example].name`, `Step[follow].name`, `Step[parameter].name`, `Step[webhook].name`.

### C.4 The helper that words a program fault

> One helper, which takes the promise that was broken, from a closed list, and the facts as data.
> No other file words an error.

## 3. What it replaces

From "Source code is read" to the end of the clause. The sentences that change are:

> A string whose grammar a specification defines (JSON Pointer, URI reference, path template,
> media type, status range, `format` value) is parsed once at the boundary by a parser for that
> grammar, and the result is data.

> a grammar parser's own tokenising, and comparing a whole value with a typed constant, are not.

> an exception exists only as an owner-approved entry in this document, and a check bans string
> methods everywhere else (the owner's decision card of 2 November 2026). No exception is
> approved at this version.

A `format` value leaves the list of grammars because a format name is compared whole. Appendix C
is new.

## 4. Evidence

**Commit of the prototype: GAP, to be filled with the integrator's next commit.**

**Final count: GAP, to be filled by a rerun after the cures below.** Before them, the string
counter (`pnpm --filter @engraph/castr strings`, every use taken) found 117 uses in the 84 files
of `lib/tests-picture/design/` that are not tests. Here is each one, with the line it was on.

Sixty-four are not in the compiler: 50 in `slice/proof/`, 6 in `evaluate.ts`, 4 in `elements.ts`
and 4 in `string-leaves.ts`. These are judges and listing tools. They are not Castr, and none of
it imports them. The other 53:

| Where                                                                                                         | Uses | What it is                                                                                                                                       | After the cures                                |
| ------------------------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| `slice/read/source.ts:124`                                                                                    | 3    | Finds line ends                                                                                                                                  | Source text parser                             |
| `slice/read/source.ts:198`                                                                                    | 1    | `JSON.parse`                                                                                                                                     | Source text parser                             |
| `slice/read/source.ts:408`                                                                                    | 2    | **Fault.** Knows a `js-yaml` failure by its message                                                                                              | Known without its words                        |
| `exact.ts:66`, `:79`                                                                                          | 2    | Reads a number's digits                                                                                                                          | Number parser                                  |
| `exact.ts:34` (2), `:35`, `:36`                                                                               | 4    | **Fault.** Splits the printed form of a double                                                                                                   | Gone                                           |
| `exact.ts:143`                                                                                                | 3    | Prints a number                                                                                                                                  | Number printer                                 |
| `slice/read/pointer.ts:28`, `:34`, `:39`, `:43`, `:46`                                                        | 5    | Reads a JSON Pointer                                                                                                                             | Reference parser                               |
| `slice/read/pointer.ts:83`, `:86`, `:89`                                                                      | 3    | **Fault.** Tells kinds of reference by prefix, and refuses any percent escape                                                                    | Reference parser, which decodes them           |
| `slice/read/pointer.ts:62`, `slice/read/source.ts:345`                                                        | 2    | Prints a place in a list                                                                                                                         | List place printer                             |
| `slice/grammar/reference.ts:23`, `:36`, `:37`, `:42`                                                          | 4    | Prints a reference                                                                                                                               | Reference printer                              |
| `slice/read/path-template.ts:43`, `:52`, `:56`                                                                | 3    | Reads a template                                                                                                                                 | Template parser                                |
| `slice/read/boundary.ts:79`, `:80` (2)                                                                        | 3    | **Fault.** Reads the first characters of a path outside a parser                                                                                 | Template parser                                |
| `slice/read/boundary-operation.ts:27`                                                                         | 1    | Makes the table of response keys                                                                                                                 | Response key printer, so the two cannot differ |
| `slice/write/openapi/operation.ts:221`, `slice/write/registries.ts:39`, `slice/write/endpoints/module.ts:216` | 3    | **Fault.** A code made text in three places                                                                                                      | Response key printer                           |
| `slice/write/types/parts.ts:33`, `:222`                                                                       | 2    | **Fault.** Lower-cases a header name in a writer                                                                                                 | Header name parser                             |
| `slice/read/keywords.ts:57`, `:72`; `slice/read/reading.ts:126`, `:135`, `:202`; `slice/read/scalar.ts:96`    | 6    | **Fault.** Words a refusal by a template                                                                                                         | Carried as data                                |
| `boundaries.ts:42` (2), `:50`, `:58`, `:66`                                                                   | 5    | Words a program fault                                                                                                                            | Helper of C.4                                  |
| `slice/read/boundary.ts:255`                                                                                  | 1    | **Fault.** Stops the run, in words, when a caller asks for an operation the document does not have. That is the caller's mistake and not Castr's | A refusal, as data                             |

**What the counter cannot see.** Its own header says so: text given to a function that reads it,
and text with no substitution. A search by hand of the same files found these:

- `slice/grammar/reference.ts:28`, `encodeURIComponent`: in the reference printer.
- `slice/read/source.ts:188`, `Number(text)` to learn that a number is too great for a double, with
  a list of the words for infinity at `:173`: **a fault**; the number parser says the same.
- `slice/read/source.ts:409` and `:416`, a second `js-yaml` message compared: **a fault**, with `:408`.
- `slice/tree.ts`, the TypeScript scanner: the identifier check of C.1.
- Seven more errors with fixed words, each for a program fault: `slice/read/schema.ts:118`,
  `slice/write/endpoints/module.ts:271`, `slice/tree.ts:60`, `:85` and `:137`, `root.ts:276` and
  `boundaries.ts:34`. They go to the helper of C.4.
- `slice/write/json-schema/document.ts:104`, an error when a caller asks for an address that holds no
  schema: **a fault**, for the reason given for `boundary.ts:255`.
- Two errors in `slice/write/zod/by-hand.ts` (`:68`, `:97`), which is an aid for tests.

**Tests:**

- `string-leaves.e2e.test.ts`, "are each listed with a reason, and no entry is for a string that is
  gone" and "include 36 kept as text in a grammar a specification defines". The compiler finds the
  strings, so one added to the model without a reason fails. It reads `model.ts` and `boundary.ts`.
  The two strings of `root.ts` in C.3 were found by hand; the test reads that file after the cures,
  and the two numbers above are then checked.
- `slice/grammar/reference.unit.test.ts`: 16 awkward names are printed as the standards say, read
  back to the same steps by the standards' own decoding, and found by ajv. "every reference of Oak's
  document, read and printed, is the text it was": 93 of 93.
- `exact.unit.test.ts`, `slice/read/pointer.unit.test.ts`, `slice/read/path-template.unit.test.ts`
  and `slice/read/source.unit.test.ts`, for the parsers.

**Not shown yet:**

- Three parsers are not written: media type, runtime expression and OpenAPI version. Today
  `application/json` is compared whole and every other media type is refused; a link or a callback
  is refused; and `3.1.0`, `3.1.1` and `3.1.2` are compared whole. The three are named now so that
  writing them needs no new approval.
- No pattern is read or written by the prototype's document reader yet. `Pattern.source` rests on
  the model alone.
- The check that fails above zero is not in continuous integration. Today the counter prints a
  number and fails nothing. The check comes with the new core's first commit.

## 5. What breaks if the owner says no

- **No to the printers.** Castr cannot write OpenAPI or JSON Schema that refers to a named schema,
  because in both a reference is text. It would have to copy the schema in, which SPEC-PR-3
  forbids. It also cannot write a response key.
- **No to a string in C.3.** That string is dropped, against SPEC-PR-1, or needs a parser whose
  result nothing would use. The nearest case to change is the three texts kept beside their parts:
  a template printer could make them again from the parts, and the model would hold one truth where
  it now holds two.
- **No to C.4.** A fault inside Castr would stop it with no words to find it by.

## 6. The owner's words it rests on

- "All Castr work happens via AST not via string manipulation. Where string manipulation is
  unavoidable, ask _why_" (`docs/SPECIFICATION.md`, SPEC-AR-3, 2 November 2026).
- "No strings refers to the compiler/decompiler/ and associated state and systems, not to the
  logger, loggers use strings" (same place and date).
- "The IR and the writers must not use string manipulation. Where that constraint is impossible to
  fulfil flag it to me and we will discuss it" (in session, 24 November 2026). Each entry of C.2 and
  C.3 is such a flag.
- "Generally please remain strict, no string manipulation for compilation-decompilation" (in
  session, 19 December 2026).
