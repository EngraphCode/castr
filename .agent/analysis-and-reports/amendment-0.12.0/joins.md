# Amendment 0.12.0: the joins owed when the drafts become one text

This is the work list for unit A3a of the plan (`.agent/plans/active/ast-only-castr.md`), which
assembles the drafts in this folder into one text. It holds the corrections that cross two drafts,
the findings to add, and what was decided between them. It proposes no text for the specification,
and nothing in it is approved. [The README](README.md) says what comes before the join.

## From the clause drafts

- closure-and-proof.md, P-8: "every run's report states both limits once" -> "the report of every run that writes Zod states both limits once".
- vocabulary.md, P-9 decimals: "Every run's report states this once." -> "The report of every run that writes Zod or TypeScript states this once."
- capability-and-home.md, P-3: "and the run's report says so once" -> "and the report of every run that writes such a schema says so once".
- SPEC-P-3 is edited in vocabulary.md and capability-and-home.md: one text.
- SPEC-P-9 (integers, decimals): its author advises the second version, as Oak has no integers. Decide at A3a.
- string-exceptions.md lists 65 strings, counted at prototype commit `00dbfafc`. Commit `6ef235ae` has 62: `RootEncoding.headers`, `RootResponse.headers` and `RootResponse.follows` are gone, and `Written.as` is now `Spelling.as`. Take the final count and commit at A3a.
- z.url(): the owner chose to keep refusing it on reading Zod; lane Z reads it. Settle before ZA3 (second version).
- Findings of the slice reviews that change the model: to be added to A2a and A2b.
- Every draft names the prototype commit once the cures are in.
- Appendix D is claimed twice. checks.md calls its list of changed checks Appendix D, sections D.1 to D.4, and SPEC-G-3 there names it. model-shapes.md and model-boundaries.md give the model as Appendix D, sections D.1 to D.27. One takes another letter, and every sentence that names it follows.

## From the attempts to break the prototype (19 December)

- SPEC-S-4: webhooks need an address (an operation at no path); `additionalOperations` need a row in B.4; endpoints lack SPEC-E-1's `schema` address.
- Appendix A needs rows, each a located refusal: number-keyed records (SPEC-P-2); a check on JavaScript's own `length` property (SPEC-P-5); a closing union as a side of an intersection, as `abort` can decide acceptance; a tuple with an optional item before a defaulted one; a template literal part whose pattern Zod joins differently from its meaning (or: read the final pattern); `z.withParser`; `z.stringFormat` with a function; `.prefault` beside `.optional()` drops the prefault. A pipe of two data schemas: A rejects it by name though no function is in it; keep or change, say why.
- SPEC-P-3 asserts `format`. Under `not`, asserting widens: `{"not":{"format":"email"}}` refuses every string by JSON Schema's default and accepts "x" when asserted. The clause must say so, and the report must state it.
- z.url() trims its value and `normalize` rewrites it, which SPEC-P-2 does not allow. Writing Zod for `format: uri` with z.url() returns `' https://a.b/ '` trimmed, where ajv refuses that text. State it under SPEC-P-8 beside the 7 malformed texts.
- MCP tools: `annotations`, `_meta`, `icons`, `execution` have no place in the model, and a tool with no HTTP operation has no kind. Section 11 leaves building tools to the consumer: A2b says so, with the room left.
- The strings kept as text: `string-exceptions.md`, read again at the last prototype commit. SPDX expression: ask for it by name. Printers (reference, path template) are named beside the parsers: each prints a tree of a grammar, and is the exact reverse of its parser.
- canonical is for comparing and never for writing; a comparison leaves the record out.

## From wave A-2, decided

- SPEC-E-1 gains `servers` (the prototype writes them; rows-document.md has the text) and what a named security scheme is (a bearer token, a key in a header), so a client needs nothing from the document. The prototype's endpoints give both, and `tags`, since commit `00dbfafc`.
- A keyword that its own document's version does not define but 2020-12 does (`prefixItems` in draft-07) is not said of a shape: it goes to the record's ignored list, with why, and the report states it. Written out as 2020-12 it would start to decide.
- surface.md: an operation with no `operationId` is built (two real documents prove it); its sentence that such are refused goes, and SPEC-S-4's NOT-YET-BUILT sentence with it.
- The key of a media type is its one printed form (`a/b;c=d`), not the source's spelling: two spellings of one media type are one key. B.4 and SPEC-S-4 say so. A component's, a path's and a status's key stay the source's text.
- SPEC-E-1: `responses` is always there, empty where none is stated (a field that may be missing is one more case for each reader). The prototype has it so.
- Words beside a `$ref` need a row of their own: `.meta()` in Zod also reports the target's words; JSON Schema keeps them apart.
- B.3's `default: D` is "Carried" save for a number no JavaScript number stands for, which is refused and located.
- Sample counts in every draft are 77,729 (29,120 accepted, 48,609 refused), 0 disagreements, the same at commit `6ef235ae`; read them again from the last prototype commit at A3a. `uri` strings in the closure test: seven.
- Section 3, "by companion": the words "also visible as documentation" go. Types hold no comments in this version (the plan's choice: a comment's end is not escaped); B.2 and B.3 follow. Named in the request to the owner.
- SPEC-P-9 covers a number too large for JavaScript (`1e400` reads as infinity): refused and located, as a bound is. The type writer refuses a `maximum` it cannot say by the same rule as the Zod writer, since commit `6ef235ae`: B.1 rule 3 says so.
- SPEC-E-1 after the prototype's change to the endpoints: gains `servers` with their descriptions, `deprecated`, and on each security entry `kind`, `description`, `deprecated`; every content entry is `{ mediaType, schema }`; loses the `components` address. `x-` fields are carried in the model and the report states that endpoints leave them out: they are not a refusal (the owner's "Carry and report").
- D.16 of model-boundaries.md overlaps D.10 and D.11 of model-shapes.md (definition, resource, alias, edge), and five faults stand in both D.12 and D.26: one text each. Faults that the prototype's later changes add are named from the code at A3a.
- Where a refusal points: the reader's says the place in the source document (a pointer, with line and column where there is text); every later stage says the steps in the model, and the record's places lead from one to the other. SPEC-R-2 says both.
- SPEC-AR-2's two added sentences (model-shapes.md): keep if they say what no other clause does.
- For the owner, plainly: `whose` names a source (`zod`, `draft-07`) inside the neutral model only where two sources give one name two meanings.
- `partAt` is gone (`definitionAt`); the record's `Written` is `Spelling`; every string format's `whose` is stated, `shared` for the plain meaning; canonical for a description is `canonicalRoot` and leaves the record alone; Appendix C.1 gains the printers for template literals and runtime expressions; C.4's check exists and its list is the appendix's list.
- `/a/{x}` beside `/a/{y}`: the prototype at `6ef235ae` finds no fault, and its next wave, P-14, makes it one. OpenAPI says templated paths with the same hierarchy but different names are identical and must not both exist: that stands, after the author of the fault reads the sentence in both versions.

## From the hosted review of pull request 220

- SPEC-R-1 (report-and-endpoints.md): its closed list, and the `ReportEntry` type, have no entry for a keyword that the source's dialect ignores, such as `prefixItems` in draft-07. D.14 of model-shapes.md, and "From wave A-2, decided" above, say that the report states it. Give the list and the type an entry with the keyword, its place and why, or take the promise out of both.
