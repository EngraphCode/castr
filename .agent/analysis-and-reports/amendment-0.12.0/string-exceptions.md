# Strings: what may read text, what may make it, and what is kept as text

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

Clause: **SPEC-AR-3**, with a new **Appendix C** that it names.

**What is asked.** The owner is asked to allow, by name: 65 places where the model keeps text that
some published grammar describes; the parsers that read characters; the printers that reverse them;
and two makers of words for a person. None is approved.

**The honest doubts, first.**

1. **The rest of an address is not parsed.** In `/lessons/{id}/quiz`, Castr reads the variable and
   keeps `/lessons/` and `/quiz` as text. `/` divides that text and `%` escapes a character, and the
   model says neither. A callback's address is the same. Two of the 65.
2. **A regular expression decides which values are accepted, and Castr does not read it.** Most of the
   others only name or describe something; this one is a rule. One of the 65.
3. **No check yet stops another file working on characters.** There is a counter, run by hand.
   Outside the files listed here it finds one use today, in `canonical.ts`: two fixed texts side by
   side are joined into one when two models are compared. It should go before approval.
4. **Nine of the 36 "tokens" are not always tokens.** The name of a query parameter may be any text; that of a
   header may not. The model keeps both in one place.
5. **A licence expression fits none of the four classes the owner chose.** `MIT OR Apache-2.0` has
   parts. One of the 65.
6. **The address a document came from will have to be read by someone**, to complete a server address
   such as `/v1`. Castr does not do it. Two of the 65.
7. **Numbers go through text.** To find the nearest JavaScript number to an exact one, Castr prints it
   and lets the language read it back; the other way, the language prints and Castr reads.
8. **The printer of runtime expressions is not written.** Nor does the document reader or writer handle
   links, callbacks or regular expressions yet, so for those the request rests on the model alone.

## 1. SPEC-AR-3: new text

The owner's quotations at the head of the clause stay. Everything after them is replaced by this:

> Source code is read through syntax trees and the type checker: every recognition is made from a
> resolved symbol or type, never from a node's text. Generated code is built as syntax-tree nodes
> and printed by the compiler's printer; data formats are built as values and serialised once at
> the edge. No writer assembles target syntax as text and no model value holds rendered output.
>
> String manipulation is reading characters to find meaning (prefix checks, splitting, searching,
> changing case, regular expressions) or building text by joining. Comparing a whole value with
> another is not. The compiler and decompiler (every parser and reader, the model, every writer and
> generator) and their associated state and systems do no string manipulation, with these
> exceptions and no others:
>
> 1. **A named parser** (Appendix C.1). A string whose grammar a specification defines is read once,
>    at the boundary, by the one parser of that grammar, and the result is data.
> 2. **A named printer** (Appendix C.2). Where a target's own notation is text in such a grammar, one
>    printer writes it, beside the parser it reverses. Its parser reads what it prints back to the
>    same value. A value that no text stands for is refused and located.
> 3. **A string kept as text** (Appendix C.3). The model keeps text in such a grammar only in the
>    places named there. Nothing but a parser of C.1 reads its characters.
> 4. **Words for a person** (Appendix C.4). A refusal, a warning and an entry of the report are data.
>    One maker turns them into sentences, and another words a fault of Castr itself. Nothing in
>    Castr reads the result.
>
> Logging is outside this rule; the owner, 2 November 2026: "No strings refers to the
> compiler/decompiler/ and associated state and systems, not to the logger, loggers use strings".
>
> A check that reads types, and not only the names of methods, fails on any string manipulation
> outside the files of C.1, C.2 and C.4. A second check fails when the model holds a string that is
> not listed with its reason. Where string manipulation seems unavoidable anywhere else, the work
> stops and asks the owner why it is needed (SPEC-I-1). An entry joins Appendix C only by amendment.

## 2. Appendix C: new text

### C.1 and C.2: the parsers, each with its printer

> Each grammar has one place, which holds its parser and its printer together. "None" means that nothing in
> Castr makes such text.
>
> | Grammar                                                   | What the parser gives                                             | Its printer, and why one is needed                                                |
> | --------------------------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------- |
> | JSON Pointer (RFC 6901)                                   | The steps, decoded                                                | Part of a reference; and the place named in a refusal                             |
> | Reference (RFC 3986, its fragment a pointer or an anchor) | Steps, an anchor, or "another document"                           | JSON Schema and OpenAPI define a reference as text: `#/components/schemas/Lesson` |
> | Path template, for a path and a server's address          | Fixed texts and variables, in order                               | OpenAPI files a path under its text; so do the types and the endpoint data        |
> | OpenAPI version                                           | Three numbers, and a label if there is one                        | The `openapi` field                                                               |
> | Runtime expression (OpenAPI, "Runtime Expressions")       | What is read of a request or response while an API runs           | A link or a callback in OpenAPI                                                   |
> | Media type (RFC 9110, 8.3.1 and 12.5.1)                   | Type, subtype and parameters, in small letters where case is none | The key of a body's or a response's content                                       |
> | Response key                                              | A code, a class such as `4XX`, or the rest                        | The key of a response. Parser and printer share one list                          |
> | Decimal number (RFC 8259, section 6)                      | A whole number and a power of ten, both exact                     | The text from which the language takes the nearest double                         |
> | JSON (RFC 8259) and YAML 1.2, whole texts                 | Values, each with its place. `JSON.parse` and `js-yaml` read them | The language's own serialiser, once, at the edge                                  |
> | Line ends, the YAML version line, a YAML number           | Line and column; the version; whether a text is a number          | None                                                                              |
> | Values a line each (`Set-Cookie` in OpenAPI 3.2)          | The values                                                        | None                                                                              |
> | Header name (RFC 9110, 5.1)                               | Whether two names are one, whatever their case                    | None: a name is written as its source has it                                      |
> | HTTP authentication scheme (RFC 9110, 11.1)               | The name in small letters                                         | None: that name is written                                                        |
> | Content encoding (RFC 2045, 6.1)                          | Whether the RFCs name it, whatever its case                       | None: the name is written                                                         |
>
> The names of HTTP methods, formats and JSON Schema keywords are looked up whole in fixed lists, and
> no character of them is read. The TypeScript compiler's own scanner checks that a name Castr chose
> for generated code is an identifier; no name from a source becomes one.

### C.3 Strings the model keeps as text: 65

> `A[b].c` is the field `c` of the form `b` of `A`. The four classes are those the owner chose on 28
> November 2026. Some names are not in the model itself: five are in the faults a check gives
> (`Fault`, `DefinitionFault`), two are in the record (`Written.as`, `Ignored.name`), and three
> repeat a string of the model with its references followed (`RootEncoding`, `RootResponse`).
>
> #### An address to follow: 19
>
> **A URI or URI reference (RFC 3986): 16.** A person or a client follows it. Castr never resolves it or
> looks inside it. _To remove:_ a URI parser and printer, whose parts nothing would use.
>
> - `Api.contact.url`, `Api.licence.held.url`, `Api.terms`, `Link.url`
> - `Example.value[elsewhere].url`, `Example.value[data and elsewhere].url`
> - `Flow.refresh`, `Scheme.by.authorisationCode.authorise`, `Scheme.by.authorisationCode.token`,
>   `Scheme.by.clientCredentials.token`, `Scheme.by.deviceAuthorisation.device`,
>   `Scheme.by.deviceAuthorisation.token`, `Scheme.by.discovery`, `Scheme.by.implicit.authorise`,
>   `Scheme.by.metadata`, `Scheme.by.password.token`
>
> **An email address (RFC 5322): 1.** As above. _To remove:_ an email parser and printer.
>
> - `Api.contact.email`
>
> **The fixed text of an address, between its variables: 2.** Castr gives it back as it was and compares
> it whole. Two spellings of one address, such as `%61` and `a`, are two addresses to Castr.
> _To remove:_ read each into segments, with escapes undone, and print them again.
>
> - `TemplatePart[text].text`, `Callback.calls.to`
>
> #### A single token: 36
>
> A token is one piece with no parts, so there is nothing to parse it into. It is compared whole, or
> by the parser of C.1 that knows its case. _To remove one:_ nothing can, short of dropping the name. The
> seven marked \* can hold text that is no token; splitting those by what they are of would leave only
> true tokens here.
>
> **A token of HTTP (RFC 9110, 5.6.2): 17**
>
> - Headers: `Encoding.headers`, `Response.headers`, `RootEncoding.headers`, `RootResponse.headers`,
>   `Step[header].name`, `Runtime.part[header].name`, `Ignored.name`
> - Methods: `Method[other].token`, `Fault[method by another name].token`
> - Media types: `MediaRange.type`, `MediaRange.subtype`, `MediaRange.parameters` (its names are tokens;
>   its values are any text)
> - Parameters: `Parameter.name` \*, `Step[parameter].name` \*, `Follow.parameters.name` \*
> - Security: `Scheme.by[http].name`, `Scheme.by[key].name` \*
>
> **A component name (OpenAPI, the Components Object): 6**
>
> - `Alias[component].name`, `Response.follows`, `RootResponse.follows`, `Step[follow].name`,
>   `Step[part].name` \*, `DefinitionFault[one name for two].name` \* (a tag is filed here too, and its
>   name is any text)
>
> **An anchor (JSON Schema Core, 8.2.2): 4**
>
> - `Alias[anchor].name`, `Resource.dynamicAnchors`, `Shape[reference-in-scope].anchor`,
>   `DefinitionFault[anchor of nothing].anchor`
>
> **A name from a registry: 5**
>
> - A format that decides nothing: `Said.format` (JSON Schema lets any text stand here)
> - A format that decides something, met in the wrong place: `Fault[format only said].name`
> - A content encoding (RFC 2045): `ContentEncoding[other].token`, `Fault[encoding by another name].token`
> - A signing algorithm (RFC 7515, 4.1.1): `StringFormat[jwt].algorithm`. _To remove:_ a closed list of
>   the registered names, which would refuse a new one
>
> **A scope of OAuth 2.0 (RFC 6749, 3.3): 2**
>
> - `Flow.scopes`, `Requirement.asks` \* (for a scheme that is not OAuth it is a role, and any text)
>
> **A name of XML (Namespaces in XML, NCName): 2**
>
> - `XmlName.name`, `XmlName.prefix`
>
> #### An identifier, or a reference as its source spelt it: 8
>
> It is compared whole, and nothing reads its parts. _To remove:_ a URI parser and printer.
>
> - Of a resource or a definition: `ResourceId[identified].as`, `Alias[identifier].uri`
> - Of a vocabulary: `Resource.vocabularies`
> - Of an XML namespace: `XmlName.namespace`
> - Of a thing the source refers to and does not hold: `Called[reference].reference`
> - Where a document was got: `Documents.entry.from`, `SourceDocument.from`. These locate and do not
>   identify. A client needs the parts to complete a relative server address
> - A reference as it was written, kept in the record and never read again: `Written.as`. _To remove:_
>   drop it, and lose the source's spelling
>
> #### A regular expression: 1
>
> Its grammar is that of ECMA-262. Its dialect and its flags are data beside it. The engine that runs
> it is its parser. Castr moves it whole and never edits it. _To remove:_ a full parser and printer of
> regular expressions.
>
> - `Pattern.source`
>
> #### None of the four classes: 1
>
> An SPDX licence expression. It tells a person what the licence is, and nothing depends on its parts.
> _To remove:_ a small parser and printer for `AND`, `OR`, `WITH` and brackets.
>
> - `Api.licence.held.spdx`

### C.4 The two makers of words

> - **Of a refusal.** One file takes a refusal, from any stage, as data, and gives a sentence. _To
>   remove:_ give the person the data alone.
> - **Of a fault in Castr itself.** One helper takes the promise that was broken, from a closed list, and
>   the facts, and stops the run. _To remove:_ fixed words, with the facts beside them as data.

## 3. What it replaces

In SPEC-AR-3, from "Source code is read" to the end. These sentences change:

> A string whose grammar a specification defines (JSON Pointer, URI reference, path template,
> media type, status range, `format` value) is parsed once at the boundary by a parser for that
> grammar, and the result is data.

> a grammar parser's own tokenising, and comparing a whole value with a typed constant, are not.

> an exception exists only as an owner-approved entry in this document, and a check bans string
> methods everywhere else (the owner's decision card of 2 November 2026). No exception is
> approved at this version.

A `format` value leaves the list of grammars, because its name is looked up whole. Appendix C is new.

## 4. Evidence

Commit `00dbfafc` of the prototype (tree `ac8faa33`), run on 19 December 2026. Paths are under
`lib/tests-picture/design/`.

**The 65 are all there are, by the compiler.** `string-leaves.e2e.test.ts` finds every string in the
types and compares it with the list: 158 strings, of which 65 are text in a grammar, 77 are data and 16
are words for a person. Three tests of three pass. A string added to `types/tag.ts` with no reason made the
first fail by name. To print the 65, from `lib`:

```sh
node --import tsx --input-type=module -e "
const all = await import('./tests-picture/design/string-reasons/all.ts');
for (const { leaves } of Object.values(all))
  for (const [name, reason] of Object.entries(leaves))
    if (reason.why === 'grammar') console.log(reason.is + ': ' + name);" | sort
```

**What the test cannot see** is whether a string was put in the right kind. These are listed as data or
as words, and the owner may see them otherwise:

- `Step[named].name`, the key of a schema. OpenAPI limits it as it limits `Alias[component].name`, which is
  in the 65; JSON Schema does not limit it.
- The names of extension fields, which in OpenAPI begin with `x-`.
- `Example.value[serialised].text` and `Example.value[data and serialised].text`: text in the grammar of
  its media type.
- Every description: OpenAPI lets it be CommonMark. It is never read.

**Each printer against its parser.** All of these pass:

| Printer            | File under `slice/grammar/` | What was printed and read back                                                                   |
| ------------------ | --------------------------- | ------------------------------------------------------------------------------------------------ |
| Reference          | `reference.ts`              | 16 awkward names, each also found by ajv; all 93 references of Oak's document give the same text |
| JSON Pointer       | `pointer.ts`                | 9 pointers, both ways                                                                            |
| Path template      | `path-template.ts`          | 647 paths and 90 server addresses of real documents give the same text                           |
| OpenAPI version    | `version.ts`                | 5 versions, both ways                                                                            |
| Media type         | `media-type.ts`             | 7 both ways. 3 more give another spelling of the same media type, which is the intent            |
| Response key       | `status.ts`                 | Every key there is                                                                               |
| Decimal number     | `decimal.ts`                | 4 exact numbers; 9 doubles return from their shortest decimal                                    |
| Runtime expression | `runtime.ts`                | **No evidence: the parser is there and tested, and the printer is not written**                  |

A template or a media type that an edit could build and no text stands for is found by `faultsIn`, which
prints it and reads it back. The reference printer reaches named schemas only, in `$defs` and
`components/schemas`. A reference to another kind of part has no printer yet.

**Where characters are touched.** `pnpm strings --all tests-picture/design`, from `lib`, counts every use of
text. Of those, 94 are in Castr's own files; the rest are in judges and listing tools, which Castr does
not call:

| Where                                 | Uses | What                                                                                        |
| ------------------------------------- | ---- | ------------------------------------------------------------------------------------------- |
| `slice/grammar/`                      | 56   | The parsers and printers of C.1 and C.2: 19 files, with the reader they share (`cursor.ts`) |
| `slice/read/source.ts`                | 1    | `JSON.parse`. It also calls `js-yaml`                                                       |
| `slice/render/refusal.ts`             | 30   | The words of a refusal (C.4)                                                                |
| `boundaries.ts` and `nothing-else.ts` | 6    | The words of a fault in Castr (C.4), not yet in one helper                                  |
| `canonical.ts`                        | 1    | **Not allowed by this text.** Joins two fixed texts of a template literal                   |

No other file of Castr has a use the counter can see. It cannot see text handed to a function that reads
it. A search by hand for such functions found one more: `slice/tree.ts`, which calls the compiler's
scanner, as C.1 says.

**Not there yet:** the check that fails on string manipulation outside the named files. The counter only
prints. `checks.md` adds the check with the new core's first landing.

## 5. What breaks if the owner says no

- **To the parsers.** A path, a reference or a media type could only be compared whole. Castr could not
  follow a reference.
- **To the printers.** Castr could not write a reference, a path, a content key or a response key, so it
  could write neither OpenAPI nor a JSON Schema that refers to a named schema.
- **To a string of C.3.** It is dropped, against SPEC-PR-1, or it gets the parser its entry names. Each can
  be refused alone. The address texts and the licence expression are the cheapest to parse.
- **To C.4.** A refusal would reach a person as data, and a fault as fixed words.

## 6. The owner's words it rests on

- "All Castr work happens via AST not via string manipulation. Where string manipulation is
  unavoidable, ask _why_" (`docs/SPECIFICATION.md`, SPEC-AR-3, 2 November 2026).
- "The IR and the writers must not use string manipulation. Where that constraint is impossible to
  fulfil flag it to me and we will discuss it" (in session, 24 November 2026). Every entry of Appendix
  C is such a flag.
- "All four classes (Recommended)", his choice of which classes this amendment asks for (28 November
  2026, `.agent/memory/operational/threads/castr-correction.next-session.md`). It chose what to ask
  for, and approved no string.
- "Generally please remain strict, no string manipulation for compilation-decompilation" (in session,
  19 December 2026).
