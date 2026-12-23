# Amendment 0.12.0: the words the tables use, and the decisions of 20 November 2026

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

The owner took nine decisions on 20 November 2026. The specification holds three of them
in part or whole, and six are in no clause. This file gives text for all that is missing.

| #   | Decision, in the words of the option he chose                                | In 0.11.1                                                           | Text here      |
| --- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------- | -------------- |
| 1   | A row that fits none of the four classes: "Add a fifth class"                | No                                                                  | Section 3, B.1 |
| 2   | A check Zod has no form for: "Carried; Castr marks its checks"               | No                                                                  | SPEC-P-2, B.1  |
| 3   | A `format` value Castr has no checker for: "Carry and report"                | No                                                                  | SPEC-P-3       |
| 4   | Integers: "Accept the clause"                                                | No                                                                  | SPEC-P-9       |
| 5   | What the reader refuses by design: "Add a third kind"                        | Yes: `NOT-READ`, in section 3 and SPEC-FV-1                         | None needed    |
| 6   | The versions that come first: "3.1 and 3.2"                                  | Yes: section 6 and SPEC-C-3                                         | None needed    |
| 7   | A decimal longer than a JavaScript number holds: "Declare once, per run"     | No                                                                  | SPEC-P-9       |
| 8   | Serialisation rules: "Yes, a third column"                                   | In part: B.2 and B.3 have the column; no rule says every table does | Section 3, B.1 |
| 9   | The four declarations a reader spends in reading: "A separate sixth outcome" | No                                                                  | Section 3, B.1 |

The quotations are from the record of those answers,
`.agent/memory/operational/threads/castr-correction.next-session.md`, under "Six
decisions, by question prompt, 20 November 2026".

## 1. Section 3, the row "Scope-and-fidelity table"

### New text

| Term                         | Meaning                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Scope-and-fidelity table** | Per directed format pair, and per generator, the outcome of every construct kind in each output: **carried** (the target expresses it and its own checker enforces it); **carried with a declared limit** (the target expresses it, and its own checker enforces it except in the cases a named clause declares); **carried as structure** (it appears as type or registry structure); **carried by companion** (the target cannot enforce it, and the same run emits from the same model an artefact that does, with the constraint also visible as documentation); **outside the target** (the target is not a place for this part of meaning: the model holds it and nothing is written for it there); **unexpressible** (located rejection); **read** (a declaration that tells the reader how to read the document, and that the reader uses up in reading). Appendix B.1 limits the last two new words, outside the target and read. |

### What it replaces

The row of the same name. Its opening was "Per directed format pair, the class of every
construct kind", and it ended "**unexpressible** (located rejection)."

## 2. Appendix B.1, four more rules

### New text

4. **Every output has a column.** The columns are Zod, TypeScript, the endpoint
   definitions, and any other output the capability names. A construct that says how a
   value is put on the wire, such as a parameter's `style` and `explode`, is carried in
   the endpoint definitions, and a case that runs shows it.
5. **Outside the target has a bar.** No keyword of a schema, no value of `type` and no
   value of `format` is ever outside a target. A row of this class names the check that
   shows the model holds the construct.
6. **Read is a closed list of four.** They are `openapi`, `jsonSchemaDialect`, `$schema`
   and `$vocabulary`. Any other construct with this outcome is an error in the table.
7. **A check Castr writes.** Where Zod has no form of its own for a construct, the Zod
   column is carried, the row says "by a check Castr writes", and the check is marked
   (SPEC-P-2). No other column says this.

### What it replaces

Nothing. Rules 1 to 3 stay as they are.

## 3. SPEC-P-2, one paragraph at its end

### New text

A check that Castr writes is not a function supplied by the schema's author. The Zod
writer emits one only where a row of Appendix B says so, and marks it: the `params` of
the check name the construct and hold its arguments, as data. The mark says what the
check is. It does not prove who wrote it. What a reader of Zod does with a marked check
is not stated at this version (SPEC-N-3).

In section 11, the third item becomes: "Executable Zod refinements, transforms and
conversions to host-language objects, where a schema's author wrote them."

### What it replaces

SPEC-P-2 gains the paragraph and loses nothing. The third item of section 11 was
"Executable Zod refinements, transforms and conversions to host-language objects."

## 4. SPEC-P-3, two sentences at its end

### New text

A `format` value that the source format's specification does not define is an
annotation: Castr carries it, refuses no value because of it, and names it in the run's
report. A value the specification does define has a row in Appendix B, and is
`NOT-YET-BUILT` until Castr has built that row.

### What it replaces

Nothing. The clause says today that Castr reads `format` "as an assertion in every
format", which is false of a value nobody has defined.

### What the owner should see

The option he chose spoke of any value "Castr has no checker for". This text is
narrower. If a defined value with no checker were only an annotation, a missing checker
would weaken a schema and no count would show it (SPEC-PR-6).

## 5. SPEC-P-9, numbers in JavaScript outputs (new)

### New text

- **SPEC-P-9 Numbers in JavaScript outputs.** Zod and TypeScript hold a number as a
  JavaScript number. Two limits follow. Each is a declared limit of the output and not
  fidelity to the source.
  - _Integers._ The model keeps an integer exactly. Where a schema's `type` names
    `integer` and not `number`, with any `format`, TypeScript writes `number`, and Zod
    asserts an integer from −9007199254740991 to 9007199254740991, the range in which
    JavaScript holds every integer exactly. So the validator can refuse a large integer
    that the source accepts, and never accepts one rounded. It also never accepts a
    value the source refuses: where the assertion would cause that, as it can under
    `oneOf` or `not`, Castr gives a located rejection. The run's report, a comment in the
    TypeScript and an annotation in the Zod each state the limit where it applies. The
    annotation holds the source's `type` and `format` as data, so that they can be read
    back; its form waits on SPEC-N-3. Writing `bigint` is a later capability.
  - _Decimals._ A JSON parser rounds a number with more digits than a JavaScript number
    holds, before any validator sees it. Every run's report states this once.

SPEC-G-4 gains one sentence with it: "For a shape whose Zod asserts the range of
SPEC-P-9, the sample holds 9007199254740992 and −9007199254740992; there the Zod
validator may refuse what the source accepts, and the reverse is a disagreement."

### What it replaces

Nothing.

## Evidence

Test names are under `lib/tests-picture/design/slice/` on the branch
`design/model-prototype`, run on 19 December 2026 against Oak's v1 document.

| Text                              | What supports it                                                                                                                                                                                                                                                                                                                                                                               |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The endpoint column (rule 4)      | `proof/boundaries.e2e.test.ts`, "are the same in every output, for each of its 32 operations": 32 of 32 endpoint definitions match the raw document, with `style` and `explode` compared                                                                                                                                                                                                       |
| Outside the target (rule 5)       | `oak-returns.e2e.test.ts` shows the model holds what no schema says, such as the server and an operation's tags: taking either out is seen                                                                                                                                                                                                                                                     |
| Read (rule 6)                     | `lib/tests-picture/rows/picture-rows.e2e.test.ts`, on `main`, fails if a row proposed as read is not one of the four, or if a schema keyword is proposed as outside a target. Oak's document uses `openapi` alone of the four                                                                                                                                                                  |
| A marked check (rule 7, SPEC-P-2) | No prototype test: Oak's document needs no such check. Trials of 23 November 2026 showed that `params` is kept in the check and can be read back (`.agent/analysis-and-reports/tables-first-slice-draft-2026-11-23.md`, "Where a check can sit and what it can hold")                                                                                                                          |
| An unknown `format` (SPEC-P-3)    | None. Oak's document uses `uri` alone, and the prototype refuses every other value                                                                                                                                                                                                                                                                                                             |
| Numbers (SPEC-P-9)                | No prototype test: Oak's document has 141 schemas of `type: number` and none of `type: integer`. Runs of 22 November 2026 showed what `z.int()` accepts, what the JSON parser rounds, and that `oneOf` of an integer and a number would accept 9007199254740992 where the source refuses it (`.agent/analysis-and-reports/amendment-part-two-draft-2026-11-22.md`, "Facts the draft rests on") |

## What breaks if the owner says no

- **To the fifth class, the third column or "read":** the tables cannot be finished. A
  row for a server, a tag, a parameter's `style` or `openapi` itself has no true outcome
  to name in some column. SPEC-N-5 stays open, and SPEC-C-1 cannot be advertised.
- **To marked checks:** Castr refuses each construct Zod has no form for, such as
  `uniqueItems`. Oak's document is not affected.
- **To the two sentences of SPEC-P-3:** a document with a made-up `format` is refused, or
  Castr claims to assert something nobody has defined.
- **To SPEC-P-9:** no row for an integer can be written. Oak's document is not affected,
  so this clause can wait for the version that brings those rows.

## The owner's words

On integers, 20 November 2026, before he accepted the clause: "I need you to suggest the
best options here, step back and consider the intended impact and desired user value
first. Whatever we decide, it must be clearly communicated, especially if it is a
transformation that means the reverse transformation does not give back the original
semantic meaning". Every other quotation of his is in the table at the top, from the
same record.
