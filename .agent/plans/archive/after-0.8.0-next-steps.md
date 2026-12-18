---
title: After specification 0.8.0 — the next steps
status: superseded
lane: archive
created: 2026-11-22
last_updated: 2026-12-18
superseded_by: .agent/plans/active/ast-only-castr.md
destination: docs/SPECIFICATION.md
parent: castr-course.md
owner_directive: >-
  Owner, 2026-11-22: "Please plan the next steps, use the OCE cognitive and other
  skills as appropriate, make sure the plan includes requirements to periodically
  step back and assess value, and separately to run the decision matrix on
  unknowns. The next piece of work will happen in a fresh session, so make make
  sure that everything relevant is recorded in the repo". The same day, asked
  where a bounded fix of Oak's refusals goes: "Fix first". The same day, after the
  trace of N0, by question prompt: the two rows that stop Oak's document are carried
  in 0.8.1 ("Carry in 0.8.1"), and the fix is built once that text is approved
  ("Build with the text"). The same day, after two attacks showed the two rows cannot
  be written in 0.8.1, asked where their text comes from: "With the tables, in order".
todos:
  - id: N0-FIX
    content: 'The fix of what stops Oak''s document, built once approved text classes the rows it touches (not every row of the tables), proved by the picture. Its trace is done. Finished only when the thread record holds its step-back answers and matrix rows under "Step log".'
    status: completed
    depends_on: [N5A-ROWS-FOR-N0]
  - id: N5A-ROWS-FOR-N0
    content: 'The small amendment (0.9.0) that classes the rows the fix touches, approved by the owner in their own words. It is the first part of the tables step and the only part the fix waits on. Finished only when the thread record holds its step-back answers and matrix rows under "Step log".'
    status: completed
    depends_on: []
  - id: N1-REPIN
    content: 'The picture pins the latest revisions of the publisher schemas for OpenAPI 3.1 and 3.2. Finished only when the thread record holds its step-back answers and matrix rows under "Step log".'
    status: completed
    depends_on: []
  - id: N2-REFUSALS
    content: 'The picture has cells for what the reader refuses under SPEC-FV-1 and SPEC-FV-2, and they show what Castr does today. Finished only when the thread record holds its step-back answers and matrix rows under "Step log".'
    status: in_progress
    depends_on: []
  - id: N3-CORRECTIONS
    content: 'Specification 0.8.1, the corrections to part one, approved in the owner''s words or withdrawn. Withdrawn on 22 November 2026 after four attacks; its corrections are carried by N7. The thread record holds its step-back answers and matrix rows under "Step log".'
    status: completed
    depends_on: [N1-REPIN]
  - id: N4-NUMBERS
    content: "Part two of the amendment, numbers in JavaScript targets, approved in the owner's words or withdrawn. Withdrawn as a part of its own on 22 November 2026 after three drafts; numbers are written with the tables in N5 (the seat''s reading of owner decision eighteen)."
    status: completed
    depends_on: [N3-CORRECTIONS]
  - id: N5-TABLES
    content: 'Part three of the amendment, the table vocabulary with the tables (SPEC-N-5), approved in the owner''s words or withdrawn. Finished only when the thread record holds its step-back answers and matrix rows under "Step log".'
    status: pending
    depends_on: [N4-NUMBERS, N0-FIX]
  - id: N6-PLOT
    content: 'The remaining legs that fix Castr are written into the course from the picture''s cells, each with an observable exit state, and reviewed. Finished only when the thread record holds its step-back answers and matrix rows under "Step log".'
    status: pending
    depends_on: [N0-FIX, N2-REFUSALS, N7-REFERENCES]
  - id: N7-REFERENCES
    content: 'An amendment on references across documents, written from the picture''s cells for what the reader refuses: what a reference is for case 5 of SPEC-FV-1, that a target must be valid for the place the reference stands, what a failed fetch says, the rules of SPEC-FV-2 that turn on which documents make up a description, and the corrections the withdrawn draft of 0.8.1 leaves (the schema revisions named, with what the change does to case 4, and the list of SPEC-FV-2). Approved in the owner''s words or withdrawn. Finished only when the thread record holds its step-back answers and matrix rows under "Step log".'
    status: pending
    depends_on: [N2-REFUSALS, N3-CORRECTIONS]
---

> **The frame, restated by the owner on 24 November 2026. Read it first.** Castr was
> built incorrectly and this work is the remediation, so a pre-existing approach is
> always questioned and never a reason. Correcting the model is the work; an output is
> a consumer that shows where the model is wrong. The IR and the writers use no string
> manipulation (an AST, typed data); where that is impossible it is flagged to the owner
> and discussed. The authority is "The frame of this work" in
> [AGENT.md](../../directives/AGENT.md).

# After specification 0.8.0: the next steps

## The order from 24 November 2026

Where a line lower in this plan says otherwise, this section governs.

The owner, 24 November 2026, verbatim: "Please plan SPEC-N-1 using the OCE cognitive
skills, once the plan is reviewed and you approve it, begin the implementation". The
model's design has its own plan, [model-design.md](model-design.md), and it comes first.
Its section "The queue, each item disposed" gives every item below its place. In short:

1. **The model's design**, to the owner's approval of its amendment (that plan's M1 to
   M5).
2. **Not frozen, and independent of the design.** Each is worked when a step of the
   design waits on a review or on the owner, one at a time, and otherwise after it:
   - the writers' text assembly, rebuilt as syntax-tree nodes one unit at a time, the
     text gained after the card of 18 November first (`const` and `enum` literals in the
     TypeScript writer, `default` in the Zod writer's `.meta(`). The one part that waits
     on the model is where the Zod writer writes text the model holds;
   - one rule by which the OpenAPI reader refuses a keyword it does not read (the
     leftovers of unit 5);
   - `const` and `enum` beside a keyword that also decides, and the OpenAPI writer's
     refusal of a boolean schema.
3. **Frozen until the amendment is approved:** the model keeping a path with no
   operation, the reference a path item is given by, and `$defs`; the ignored header
   definitions leaving it; the refusals for what Appendix B.4 leaves in no row; and the
   `paths` module in `src`. Pull requests 191 and 193 stand and are not extended.
4. **Stopped by a silence in the specification:** the refusal for a declaration the Zod
   reader passes over. A Zod reader's refusals have no kind yet (the 0.8.0 row of the
   specification's change log), so text gives the kind first (SPEC-I-1).
5. **After the approval:** the second part of unit 6 (the endpoint definition's shape
   and the run report), and N6, which writes the remaining legs from the approved
   structure. Whatever of the writers' text assembly is left is one of those legs, by
   name.

N7 is neither frozen nor moved; its open kinds of reference are cases the design holds.
N2's remaining slices and N5's remaining tables are unchanged, in their waits.

This plan is a companion to [the course](castr-course.md). It holds the next steps in
enough detail for a session that starts with no memory of the last one. It is the one
statement of what is next: the thread record, the continuity file and the course point
here, and where one of them says something else about the next step, this plan governs
and the other is corrected.

## Start here in a fresh session

1. Read the top of
   [the thread record](../../memory/operational/threads/castr-correction.next-session.md):
   its first section, which is the newest state, then "Start here: handover of
   21 November 2026", "After the handover" and "The matrix pass of 22 November 2026".
   They hold what stands, the owner's decisions ten to
   fourteen, how work lands in this repository (with the commit helper), and the
   dispositions already made. Decisions one to nine are lower in that record, from "Six
   decisions, by question prompt, 20 November 2026".
2. Read this plan.
3. Check the live state before acting: `git status`, `git log -3`, open pull requests,
   open claims, open dependency alerts. A record is a pointer, not the truth.
4. Work in this repository only. The owner set one seat per repository on 21 November.
   Tell the Ecosystem repository's seat before anything is written there; nothing in
   this plan writes there.
5. Use the Ecosystem repository's copies of the cognitive skills and the decision
   lenses, never this repository's. The owner, 22 November 2026: "Don't use the local
   copies of the skills, use the OCE copies". They are in the sibling checkout
   `oak-open-curriculum-ecosystem`: the skills under `.agent/skills/cognition/`
   (`metacognition`, `proportionality`, `cricket`, `concept-exploration`, `reason`) and
   the lenses in `.agent/directives/principles.md` under "Decision Lenses". This
   repository holds copies of both at an older revision; they are not used. If the
   sibling checkout is absent, stop and say so; do not fall back to the local copies.
6. Before a step's first edit, do its step back and run the decision matrix on its
   unknowns, and write both under "Step log" in the thread record. N0's are there,
   dated 22 November. N1 is done; N3 and N4 are withdrawn. **N0 is done: it merged as
   pull request 175 on 23 November. The next step is given by "The order from
   24 November 2026" at the head of this plan.** The part of the tables it waited on
   is approved (revisions 0.9.0 and 0.9.1, 23 November). "The reframing of 23 November 2026" below holds the
   corrections of that day, which still stand; the order in its "What is next" is
   history, replaced by the order at the head of this plan. The rest of the tables
   (N5) follows the fix. N2 has its judge and two slices merged; its remaining slices
   are worked during waits.
7. Read "Review dispositions" at the foot of this plan and give each row its
   disposition before starting the step it names.

## The reframing of 23 November 2026

Where a line lower in this plan says otherwise, this section governs, and the line is
corrected when its step is next worked.

The owner, 23 November 2026, verbatim: "1. We are not building for OCE as it works now,
we are building for OCE as it should work. 2. Step back and use the OCE skills to
assess and question assumptions and framings and perspectives, and then step back again
and assess the framing of the framings. 3. You deciding something is waiting for me
does not mean I know about it, or even that I agree it should be blocked on me. Bring
blocking issues to my attedntion with blocking user questions".

Asked four questions by prompt the same day, the owner sent three back to the lenses.
On whether code may explore ahead of text: "I don't know, and this decision should not
be put to me unless it passes the decision matrix without resolution. What enables
excellence, what enables strict, everywhere, all the time, what creates value that
enables impact, and above all, what makes sense?" On how the closed reading works
across composition: "Same as before, run the decision matrix, explore the tradeoffs,
make a decision aligned with the values of the repo". On the name `__proto__`: "Is this
actually an important edge case, or is it hand wringing over a non-problem? If it is
real, consider the users, what is of value to them?" On pull requests through the
owner's sign-in: "That is an OCE rule, it does not apply to Castr while Castr is
outside OCE".

What the seat had wrong, and a conscience panel of four confirmed (the thread record's
"Step log" has the whole of it): it read "strict" as an order of work; it used prose
attacked by reviewers for questions a run decides; it stretched owner words past their
scope; it took the Ecosystem repository as it works now as the consumer; and it scored
the work on Oak's document as it is today.

What changes, each decided by the lenses and recorded with its row in the step log:

- **The consumer is the Ecosystem repository as it should work:** the whole Oak
  document, nothing removed first, nothing rewritten after. What its code does today is
  evidence, never a requirement and never a reason to value a fix less.
- **What right is, is found by running, and the proposals become runnable.** For a row,
  the seat writes by hand the output that would be right (the Zod, the type), and the
  picture's outside judges decide it: the reference validator on the source, and the
  compiler. That is test code in the picture, outside Castr, and it assumes nothing in
  Castr's code. A row's class is then read from a proposal that passes, and the tables
  are generated from those, with a short vocabulary beside them. How JSON Schema's
  keywords compose is not restated: section 5 already says meaning is the source
  format's.
- **No product code explores ahead of its text.** Section 12 says "no code assumes an
  answer", and SPEC-I-1 says no agent reinterprets a clause; with runnable proposals an
  exploration in product code is not needed.
- **The fix (N0) waits on approved text for the rows it touches,** not on every row of
  the tables. "The fix waits on the whole step" was the seat's stretching of decision
  eighteen, which answered where numbers text is written.
- **The closed reading closes the outermost object over what its branches evaluate.**
  An object that states no policy is read as if it stated `unevaluatedProperties:
false`, where it stands by itself. It is never read so at a schema applied in place (a
  branch of `allOf`, `anyOf` or `oneOf`, a `then` or `else`, a reference's target reached
  in place), and never at any depth under `not`, `if`, `contains` or a branch of
  `oneOf`, nor inside a definition reached from there. Those last parts were added on
  23 November, after two reviews of pull request 172 each gave a case, which the seat
  reproduced, where closing a nested object makes the whole schema accept more. **The
  reading is therefore a candidate, not a decision:** two reviews in a row found a
  position the seat had not thought of, so the list of keywords is what has been
  found, not a list known to be whole. Cases written by hand will not show it whole;
  act 5's check over generated schemas is the instrument, and it runs before any words
  on composition are brought to the owner. On the 51 values of the
  [trial](../../analysis-and-reports/closed-reading-trial-2026-11-23.md) the candidate
  never accepts what the source refuses, and a schema of the shape of Oak's quiz
  schemas accepts what one branch accepts. That all 16 of Oak's quiz schemas have that
  shape was computed from the document; the trial runs one schema of the shape, not
  the 16, and their branches state their own policy, so none of the keywords above
  bears on them. The seat's literal reading widens in cases the trial
  shows, so the fault found on 23 November was in that reading. The words that say
  which schemas describe objects are still owed as text.
- **The name `__proto__` is a declared limit of the Zod target, not a check.**
  JavaScript can hold an own property of that name (`JSON.parse` makes one), and Zod
  drops it wherever unknown keys are allowed. So a value with such a property is not
  carried whole by the generated validator. The specification and each run's report say
  so once, as the owner decided for decimal precision (decision seven), so the loss is
  stated and not silent. The first slice's proposed refusal, its clause and its row G
  are withdrawn: they cost every consumer a Zod object's own methods and a walk of
  every value, for a name no real document uses. A review of pull request 172 asked for
  the refusal back; the owner's test for an edge (is it a real case, and what do users
  value) settles it as above.
- **Pull requests in Castr** are made through the owner's `gh` sign-in, each with the
  line that an agent did it. The Ecosystem repository's rule against using that sign-in
  does not apply to Castr while Castr is outside that repository (the owner's answer
  above).
- **A wait on the owner exists only once the owner has been asked by a blocking
  question,** and a question goes to the owner only after the lenses fail to settle
  it or it is theirs by nature.

Size, re-read: the first slice took seven rows, two pull requests and six pushes as
prose. The step is not worked that way again.

### What is next, written before the owner's second compaction of 23 November

The one statement of what is owed and in what order. The thread record's last entries of
23 November hold the reasoning. Acts 1 to 3 of the earlier list are done: pull request
172 merged; the course on the model was read; revisions 0.9.0 and 0.9.1 of the
specification are approved and on `main`.

1. **Finish the fix (N0) on the branch `fix/n0-constrained-map`.** Its first slice is
   built: the OpenAPI reader, the model's validator and the Zod and TypeScript writers
   handle a constrained map, every writer refuses a schema-valued `additionalProperties`
   outside the row, and Oak's document is no longer refused. Owed before its pull
   request, each test first:
   - the picture's cases for the two approved rows (a map that names no property; a
     `propertyNames` of `{type: string}`), beside its present cases, which are outside
     the rows and stay refused;
   - a tracked case for SPEC-P-7: for a value with a property named `__proto__`, the
     reference refuses, the Zod accepts, and the returned value lacks the property;
   - the line SPEC-P-7 requires in every run's report, now that Castr writes a catchall;
   - the reader's pass over headers, callbacks, path items, media types and webhooks
     (`openapi-document.object-semantics.schemas.ts`), which still refuses a constrained
     map there;
   - SPEC-G-5's third route, if a check of sample adequacy exists in code;
   - the comments and READMEs that still state one closed object model, or that no
     catchall is written;
   - the pull request, with its review exit set when it opens: two rounds, and a third
     only for a fault in what the code does.

   Finished when the picture's cells for the two rows read right and are held by tests,
   no cell that read right reads otherwise, and the thread record says what is fixed and
   what is not.

   **Merged on 23 November as pull request 175** (`bc0595d3`), after one round of
   review that found four faults, each run before it was believed and each fixed with a
   test: a property count dropped beside a map, `dependentRequired` dropped in
   TypeScript, a recursive map written eagerly, and the model's boolean nodes misread.

   **State after the resume of 23 November.** Done on the branch: the picture has a row
   and a case for each of the two approved rows, and both read right in the Zod and
   TypeScript columns; `additionalProperties: false` has a row of its own, because the
   keyword's own case is a schema-valued one and Oak's 243 other uses of the keyword are
   all `false`; a document's walk names a schema in one of the three rows by that row;
   SPEC-P-7 has a tracked case; the stale comments are corrected. Oak's document: 29 of
   75 rows not right, none refused. Not done, each with its reason:
   - **The reader's document pass is its own unit, after this pull request.** An
     experiment put a map at each position. A webhook, a component header, a component
     path item and a component media type refuse it. A header and a callback written
     inside an operation convert, and nothing is written for their schema: the pass never
     visits them, so an open object there is already let through unbuilt. So the pass is
     not a second copy of the builder's rule: it guards positions whose schemas no writer
     of Zod builds. Admitting a map there by swapping the predicate would turn a refusal
     into a silent pass. The unit is to say, position by position, what Castr does with
     a schema there, test first. Oak's document has none of these positions.
   - **The line SPEC-P-7 requires in every run's report waits on a run report.** Castr
     has none: `GenerationResult` holds content and paths only, and SPEC-P-1's list of
     supplied policies and section 5's reported defaults have nowhere to go either. A
     run report is one unit that serves all three clauses. Until it exists Castr writes a
     catchall and does not state the limit, which breaks SPEC-P-7's last sentence; the
     pull request says so.
   - **SPEC-G-5's third route has nothing to change.** No check of sample adequacy
     exists in code. The picture's control check names keywords of keyword rows only, and
     the case for the second row says in a comment which rule makes its keyword decide
     nothing.

2. **Sort the rows of Oak's document that are not right** (31 of 74 by the picture when
   this was written, before pull request 175; 29 of 75 after it)
   into three: a row that breaks an approved clause, repaired now, because SPEC-G-4 and
   section 9 bind today's code; a row that needs text, for the smallest amendment; a row
   that touches the model, where the seat steps back (SPEC-N-1). Write the sorted table
   here as the queue. The unit of work from then on is one row or one stop of Oak's
   document: text if needed, code, and the picture's cell, in one turn.

   **The sort, made on 23 November after pull request 175.** By the picture, 29 of the 75
   rows Oak's document uses are not right. They were sorted by cause, not by row: each
   cause was found by converting a small document that holds Oak's exact form of the
   construct and reading the output, and by printing the model for one operation.

   The test that separates the first class from the second, applied to every cause alike:
   a cause is repaired now only where an approved clause leaves no choice about the form
   of the output. Where a clause says what must hold and more than one form would satisfy
   it, a row comes first (SPEC-PR-2, SPEC-N-5).

   **Repair now: an approved clause is broken and the form is forced.**

   | Cause                                                                                                                                                                                                             | Rows                                 | Oak's use                                                                                                       | Clause                                                   | Where the repair is                                                                                                                           |
   | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
   | `const` is gone from every output: `{type: string, const: 'a'}` is written `z.string()`, `string`, and a JSON Schema with no `const`. The model has a place for it and the Zod writer writes it when it is there. | `const`: Zod wrong, TypeScript wrong | 81 uses, all a string beside `type: string`; among them the property that tells the branches of a `oneOf` apart | SPEC-PR-2, SPEC-G-4                                      | The first failing test locates it; the OpenAPI reader's builders never name the keyword. The TypeScript writer writes no literal type either. |
   | The TypeScript writer writes `string` for an `enum`; the Zod writer writes `z.enum`.                                                                                                                              | `enum`: TypeScript wrong             | 44 uses, all strings beside `type: string`                                                                      | SPEC-G-4: the type and `z.input` are mutually assignable | TypeScript writer                                                                                                                             |

   **A row first: an approved clause covers it, and the form is a choice.**

   | Cause                                                                                                                                                                                  | Rows                                                                                                                                                                                                                                  | Oak's use                                                                           | What the text has to settle                                                                                                                                                                                                   |
   | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | `format: uri` is written `z.url()`, which follows WHATWG; the source's format is RFC 3986. `https://example.com/%ZZ` is accepted where the reference refuses.                          | `format: uri`: Zod wrong                                                                                                                                                                                                              | 5 uses                                                                              | Which check asserts the format (SPEC-P-3), given that Appendix A classes `.refine` as outside the declarative subset                                                                                                          |
   | A source `default` reaches the JSON Schema Castr writes and not the Zod. No warning is reported.                                                                                       | `default`: Zod missing                                                                                                                                                                                                                | 18 uses on parameters: `0` nine times, `20` nine times                              | How Zod carries an annotation `default` without inserting (SPEC-P-6); the warning waits on the run report                                                                                                                     |
   | The endpoint definitions hold no summary, no request body `required`, no media type on either side, no response header. The model holds every one of them (printed for one operation). | 11 cells in the endpoint column: `operation: summary`, `request-body: content` and `required`, `content: an entry keyed by a media type`, `response: content` and `headers`, `header: description` and `schema`, and three more below | 32 summaries, one request body, one response with a header, `application/json` only | The shape of an endpoint definition (SPEC-N-4 is open). SPEC-C-1's first acceptance part names request media types and response status keys and media types; it does not name summary, headers or `required`                  |
   | A response with no `content` is written with the schema `z.strictObject({})`, which the source does not state. The picture has no case for it.                                         | none yet                                                                                                                                                                                                                              | Oak's one `302`                                                                     | What an endpoint definition holds for a response with no body. It breaks SPEC-PR-2 today; it gets a case of its own                                                                                                           |
   | Neither template writes a `paths` type. SPEC-C-1 names it and its contents.                                                                                                            | 21 cells in the TypeScript column, from `openapi: paths` to `header: schema`                                                                                                                                                          | every operation                                                                     | Rows for the document's structure to TypeScript. The consumer that fixes most of the shape is `openapi-fetch`, which the owner said stays. This is an unbuilt part of the capability, not a repair, and the largest unit here |

   **Touches the model: none found.** The model was printed for an operation with a
   summary, a required request body, media types on both sides and a response header with
   a description and a schema. It holds each. This covers the fields probed, no others.

   **The picture's own, not Castr's.**

   | Cause                                                                                                                                                                                                         | Rows                                                                            | What to do                                                                                                            |
   | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
   | The walk names `` `false` as a schema `` for every boolean schema it meets, the value of `additionalProperties` among them. Oak's 243 uses of `false` are all that value, which the closed row already holds. | `` `false` as a schema ``: Zod wrong, TypeScript wrong                          | The walk does not name the value of a keyword whose narrower row holds it; a test first. Oak's count becomes 28 of 74 |
   | No valid document differs only in a path parameter's location.                                                                                                                                                | `parameter: in: path`: not judged, twice                                        | Another kind of case, or the cell is stated as one the picture cannot judge                                           |
   | The document the case compares with holds a status range, and Castr's output for it does not load.                                                                                                            | `responses: an entry keyed by an exact status code`: endpoint column not judged | Judged once the range repair below lands                                                                              |
   | The case declares a `parameters` component with an awkward name. Why the outputs are the same without it is not established.                                                                                  | `components: an entry keyed by a component name`: two cells                     | Read the case and the output before classing it                                                                       |

   **Found beside the sort, in no row Oak uses. Each breaks an approved clause.**

   - A status range is written as an unquoted key (`4XX:`), so the module does not load,
     and as the number `4` in `errors`, which SPEC-C-1 forbids. The public type of an
     error's status is `number | 'default'`, so writing the range there changes a public
     shape, and SPEC-N-4 leaves that open (a finding of the review of pull request 176,
     checked against `definition.types.ts`). What is forced is that no module is written
     that does not load or that collapses a range: a located refusal now, the shape by a
     row. `default` sits in `errors` with `status: "default"`; whether that is SPEC-C-1's
     "treats `default` as a status" goes to the same row.
   - `minProperties` and `maxProperties` are dropped from every object. Pull request 175
     refuses them beside a map; elsewhere they still go without a word. The model has no
     place for them, so the repair is a refusal until a row carries them.
   - `items: false` is written `z.array(z.unknown())`. The model's node for a boolean
     schema is never built by the OpenAPI reader.

   **The run report, when it is built, will have four clients.** Castr has none today.
   The four are SPEC-P-1's list of supplied policies, section 5's reported defaults,
   SPEC-P-7's line, and SPEC-P-6's warning for each source `default`.

   **The queue, in order.** One unit is one cause: text if it needs any, code, and the
   picture's cell, in one turn. Three units hold more than one cause and say so: unit 6, where several
   causes share one amendment because the owner is asked once and each then gets its own
   code unit; and units 3 and 5, each a list of small causes of one kind, finished when
   every part it lists is done, in one pull request or several.

   1. `const`, reader and TypeScript writer. Merged as pull request 177.
   2. `enum` to TypeScript, with a union kept whole and its members told apart by what
      is written. Merged as pull request 178.
   3. Three of the picture's own causes. The walk and `` `false` as a schema `` merged as
      pull request 179. `parameter: in: path` stays "not judged" with its reason printed
      beside it, which is the cell stated as one the picture cannot judge; nothing more
      is owed. The case for a component's name was read: it declares a `parameters`
      component and Castr writes the parameter in place, losing the name (SPEC-PR-3).
      Oak's document has no such component; its uses of the row are schema components,
      whose names Castr keeps. So the row is to be split by kind of component, and how a
      named parameter is written joins the endpoint definition's shape in unit 6.
   4. A status range in the endpoint definitions: the key quoted so the module loads,
      and a located refusal for a range among the errors. Merged as pull request 181.
      The exact status code's cell stays not judged, because the document it is set
      against is now refused where it crashed; it is judged once a range has a shape
      (unit 6).
   5. A refusal for `minProperties` and `maxProperties`, merged as pull request 182; a boolean where a schema stands, read as the schema it is, merged as pull request
      184; and
      `const` and `enum` beside a keyword that also decides, in the Zod writer, which
      writes the literal and returns. Its case is `{type: string, enum: ['a', null]}`:
      both writers admit `null`, which the source's `type` refuses (found in the review
      of pull request 178). SPEC-PR-7 has a shape no value satisfies carried and
      reported, not narrowed. Also here: the schema builder keeps a `$ref` and reads none of the
      keywords beside it, `minProperties` and `maxProperties` apart, which it refuses, which OpenAPI 3.1 allows and which then decide nothing
      in Castr's output (found in the review of pull request 182, which refuses only a
      count of properties there). And the schema builder (`builder.core.ts`), which makes the model, keeps none of
      `not`, `if`, `then` and `else`: `{type: string, not: {const: 'a'}}` is written
      `z.string()`, and the picture reads the four rows wrong in the Zod column. The
      document pass before it does walk under those four keywords, so a rule it holds is
      applied there; it is the model that loses them. The repair is one refusal inside `buildCastrSchema`, the one function every
      position's schema goes through, so no position is left out by a list that is one
      short. Its cases are found, not listed here: one for each keyword at each caller of
      that function, a response header's schema among them, written first. Some schemas never reach that function: a component header or callback
      that nothing refers to, and a callback inside an operation, are kept as they were
      read (a late finding of the review of pull request 183). Those are the positions
      of unit 9, and the refusal has to reach them there (run in the review of pull
      request 182).
   6. One amendment for what needs text, through one round of hosted review before the
      owner is asked (act 3): `format: uri`; `default` in Zod; the shape of an endpoint
      definition, which covers the 11 cells of the endpoint column, a response with no
      body, and a status range and `default` among the errors; and where a run's report
      is returned, since `GenerationResult` is a public type and SPEC-N-4 leaves it open
      (a finding of the review of pull request 176).
   7. One code unit for each cause the amendment settles, the run report among them.
   8. The `paths` type: its rows, then the writer.
   9. The reader's document pass, position by position (left out of pull request 175).

   **Step back before the third compaction of 23 November: the order changes.** The
   picture's table for Oak's document held, at that step back, 26 rows that were not right
   (24 since pull requests 187 and 188). Two are schema
   rows, `format: uri` and `default`, and both wait on the amendment (unit 6). Of the 24
   structure rows, 21 cells are the `paths` type that nothing writes (unit 8), and the
   rest are the endpoint definition's shape (unit 6 again). Units 4 and 5 moved none of
   them: each was a silent drop in a construct Oak does not send, found by the review of
   the one before. They were right to close and wrong to keep choosing, because the
   reviews will supply one more for as long as they are taken one at a time.

   So, from here:

   1. **Unit 6, in two parts.** The first part is done as amendment 0.10.0, approved on
      23 November: rows for `default` and `format: uri` (Appendix B.3) and SPEC-P-8. The
      owner chose `z.url()` with a declared limit over a pattern of RFC 3986. The specification stands at 0.10.1 after two adjustments from its review. Its code
      follows: the Zod writer writes a source `default` into `.meta(…)` (merged as 187); and
      the picture holds the limit of SPEC-P-8 as a case of its own and prints the declared
      limits (merged as 188). Oak's document then has 24 of 74 rows not right, all of them
      the document's structure. The second part is held for its own amendment: the shape of an endpoint
      definition and where a run's report is returned, both the public surface
      (SPEC-N-4).
   2. **Unit 8 beside it**, in the wait on the owner: the rows for the document's
      structure to TypeScript, then the `paths` type. It is 21 of the 24 cells left.
   3. **The Zod reader and the declarations it passes over**, set out below. It comes
      before the leftovers of unit 5 because it loses whole schemas, and it depends on
      nothing above.
   4. **The leftovers of unit 5 become one unit, after those.** Every one of them was
      the same finding: a keyword the reader did not look at. The reader copies the
      keywords it knows and lets the others fall. The cure proposed is the other kind of
      list: the keywords the reader reads, with any other keyword of a schema refused by
      one rule, in the one function every schema is built by, and checked against the
      picture's keyword rows, which are computed from the publisher's schema and so
      cannot fall one short. It replaces the refusals written one keyword at a time and
      takes in the keywords beside a `$ref`. What would show it wrong: most keywords
      turn out to need handling of their own beside the list, so the rule buys nothing;
      or the picture's rows and the reader's keywords cannot be set against each other
      without a hand-written table. Not in it, because they are faults of writers and
      not of reading: `const` and `enum` beside a keyword that also decides, and the
      OpenAPI writer's refusal of a boolean schema.

   Found in the review of pull request 185: the place a refusal names is not uniform. A
   parameter's schema is named `/things/post/q` and a response header's
   `/things/post/headers/X-Thing`, with no status. Its tests hold the places as they
   are; making them uniform is its own change, with unit 9.

   For the next amendment, from the review of pull request 186: section 3 words "by
   companion" for a constraint a companion enforces, and Appendix B.3 uses it for a
   `default`, an annotation that nothing enforces. One class for annotations is to be
   settled for all the annotation rows together (`title`, `description`, `examples`,
   `default`), with the owner.

   **The Zod reader passes over a declaration it cannot read, without a word** (found in
   the review of pull request 187, run on 23 November). Castr writes
   `A.and(B).meta({ description: "both" })` for a described `allOf`, and
   `z.strictObject({}).catchall(z.number()).meta(…)` for a map with an annotation. Read
   back by the Zod reader, neither component is in the model at all, and nothing is
   reported. So Zod that Castr writes does not survive Castr reading it, and the loss is
   a whole component. It is older than the `default` annotation, which only makes the
   first form more common. It breaks SPEC-PR-2, and it is its own unit: first a refusal
   for any exported declaration the reader cannot read, then reading these two forms.
   It ranks above the leftovers of unit 5, because it loses whole schemas.
   Part of the same unit: metadata chained onto a reference (`Other.meta({ … })`) is not
   read, for any annotation, and a lazy reference drops it without a word (second
   review round of 187).

   **Unit 8, the prototype of the `paths` module (23 November).** It is
   `lib/tests-picture/prototypes/paths-type.ts` on the branch `feat/paths-type-prototype`,
   written from the model alone, with its tests beside it. The branch is pushed and is
   not merged: a test that holds the shape would assume rows that are not approved
   (section 12). No template writes it and nothing in `src` reads it, because its
   rows are not approved. Every schema position is written by the type writer that
   writes the exported component types. Its tests are at type level, on a client of
   `openapi-fetch` built over the type: `data` is the success body and `error` each
   error body; `components["schemas"]["X"]` is the type `X`, and `X` is `z.output` of
   the Zod schema; a missing path parameter, an undeclared method, a missing required
   body and a body of the wrong type each fail to compile; and it is written for the
   whole of Oak's document, where a client reads a lesson. The tests were checked to
   have teeth by compiling wrong client code and reading the compiler's messages.

   What it found, each a choice the rows for the document's structure have to state:

   - **A status the client's types do not key.** `openapi-fetch` 0.15.2, by the types of
     `openapi-typescript-helpers` 0.0.15 it is installed with (`OkStatus` and
     `ErrorStatus`), takes `data` from `200` to `204`, `206`, `207` and `2XX`, and `error` from a list of `4xx` and `5xx` codes, `4XX`,
     `5XX` and `default`. A `205`, a `302`, `1XX` or `3XX` is in the type and reaches neither. The declared
     range is `^0.15.0`, so a later version may differ; the observation is of these two.
     Oak's one `302` is such a response. That is what was observed of the client; how
     the row words it is for the amendment, and is not settled here.
   - **A response with no body** is `content?: never`, and a call to it gives `data` of
     `undefined`. Nothing is invented for it.
   - **An operation with no `operationId`** has no key in `operations`, so it is written
     in place in `paths`.
   - **Parameters stated on a path item** are folded into each operation by the model,
     so a path item's own `parameters` is always empty in the type.
   - **A response header** is a property of `headers`, optional unless `required`.
   - **Not supplied by the model or not written yet:** a media type component that is
     referred to; a parameter that holds `content` in place of a schema; the
     `querystring` location; `webhooks` and `$defs`, written empty; a method outside the
     eight; and the names `paths`, `operations` and `components` clashing with a
     component of the same name.
   - **Oak's document names only three schemas** (its three error bodies); every other
     body is written in place. So `components["schemas"]` is small for Oak, and the
     Ecosystem repository's present file has more names only because it is rewritten
     after generation.

   Unit 8's rows are approved: Appendix B.4, as revision 0.11.1, approved by the owner by
   name on 24 November ("I approve 0.11.1") after two rounds of hosted review of the
   draft and one of the change. There is no revision 0.11.0: the owner's first words
   named no exact version and are not an approval of record.
   Rows are not an instruction to build a writer next: what comes next is the paragraph
   below. Two faults of the model are repaired (pull request 191): a parameter stated on
   a path item and again on its operation was held twice, and a path item's parameter
   given by reference was not among the operation's parameters. One is open: the header
   definitions OpenAPI says are ignored are held in the model like any other.

   **Where the model is wrong, as the `paths` module showed on 24 November, and the order
   it sets.** Correcting the model is the work of this effort (the owner, 24 November,
   verbatim: "The model needing to change is the whole point of the current effort, this
   is not a surprise"). The module is a consumer that shows where; each item below is
   work in its own right, not a step on the way to a writer. Run through `buildIR`:

   - **The model records no reference** for a parameter, a request body, a response or a
     response header that an operation gives by `$ref`. Each is held as the object it
     points to, with nothing to say it was named. Only a path item's parameter carries a
     mark (`pathItemRef`, from pull request 191). So Castr inlines these today in every
     output, the OpenAPI it writes back among them, which SPEC-PR-3 forbids ("Castr never
     inlines a reference"); and a writer of the `paths` module could not refuse them, as
     0.11.1 requires, because it could not tell.
   - **A path item under `paths` that holds no operation is not in the model**: the
     model holds operations, and such a path gives it none, so neither the path template
     nor its parameters are kept. The first row of B.4 (a property of `paths` for each
     path template) cannot be met for it, and a refusal of its parameters could never
     fire. (A path item under `webhooks` or `components` is kept as it was read; this is
     about `paths` only.)
   - **A path item given by reference carries no mark** of it either.
   - **`$defs` is not in the model.** `webhooks` is.

   So the order for unit 8 is as follows. **From 24 November it is frozen** by "The
   order from 24 November 2026" at the head of this plan: what remains of step 1, and
   steps 2 to 4, wait on the approval of the model's design. Of the repair of the
   writers named first below, the two functions of pull requests 177 and 178 are not
   frozen, and neither is the rest but where the Zod writer writes text the model holds.

   Before any of it, a fault this seat extended and the specification already forbids.
   SPEC-AR-3 says generated code is built as syntax-tree nodes and printed by the
   compiler's printer, and that no writer assembles target syntax as text. The
   TypeScript type writer does assemble text: `writeConstType` writes a literal with
   `JSON.stringify` and `writeEnumType` joins members with `" | "`
   (`writers/typescript/type-writer/leaf-types.ts`, written in pull requests 177 and
   178), and the Zod writer writes metadata the same way. The course plan
   (`castr-course.md`) already says the TypeScript writer must move to syntax-tree
   construction. So a module of types cannot be made compliant by taking each schema's
   type from that writer: the type writer is repaired first, or the two are built
   together on syntax trees. The same clause says a string whose grammar a
   specification defines, a URI reference among them, is parsed once at the boundary
   and held as data; the marks `ref` and `pathItemRef` hold one as text.

   1. **The model keeps what it loses today**, each its own pull request, test first:
      the reference by which an operation's parameter, request body, response or
      response header was given, with the OpenAPI writer writing it back as a reference
      (pull request 193; a breach of SPEC-PR-3 that stands whether or not the `paths`
      module is ever written); then a path item under `paths` that holds no operation;
      then the reference by which a path item was given; then a document's `$defs`. A
      refusal of step 2 cannot fire for a thing the model does not hold, so each of these
      comes before its refusal.
   2. **The refusals, each with a failing case first**, for what B.4 leaves in no row:
      anything given by reference other than a schema; the presence of any map of
      `components` but `schemas`, referred to or not, since B.4 leaves each in no row; additional operations and the
      `query` method; a document that holds `webhooks` or `$defs`; a `querystring`
      parameter; a parameter or header with `content`; a media type with `itemSchema`,
      with no schema, or given by reference; an operation with no `responses`; a path
      item with parameters and no operation; a clash with the five names. And the
      ignored header definitions written nowhere, compared without regard to case. The
      prototype drops every one of these in silence today.
   3. **The module is an output of its own, and the strict reading settles that.**
      Appendix B.1 says a rejection in one column is a rejection of that output only. So
      a document the `paths` module refuses must still give its Zod and its endpoint
      definitions, for every valid document and not only the ones a suite holds today.
      The module therefore cannot be written into the one shared file in a way that lets
      its refusal stop the others: it is requested and refused apart from them. How it
      is requested (an option, a template, a file) is the public surface (SPEC-N-4); the
      writer's pull request states the form and why, and it is a question to the owner
      only if two forms survive the strict reading. A count of how many documents the
      existing suites convert that the module would refuse is still taken, as a measure
      of how much of the format the rows cover; it decides nothing.
   4. **Two gaps in the prototype's tests to close with the writer.** A body written in
      place is unproved: assert that a response body in `paths` and `z.output` of the Zod
      schema for the same operation, status and media type are mutually assignable, for
      an inline body and for Oak's lesson. And every test ran with `schemas-only` and all
      types exported; the default options are untested.

   Recorded from the reviews of pull requests 190 and 191, each with its decision:

   - **For the next amendment:** Appendix B.4 names "given by reference to a component";
     a reference may point elsewhere. No row covers that form and SPEC-I-1 stops it, so
     the writer refuses every such reference; the wording is broadened when the text is
     next amended.
   - **The approval check reads the whole cell.** It passed a row on words the seat
     wrote beside the owner's. It is to look for the version inside the quoted words
     only (`agent-tools`, the specification approval validator). Its own change.
   - **The commit tooling cannot take a rename in one commit.** The staged-files check
     wants the new path only, and the machine-local-path scan then tries to read the old
     one. A rename lands as a removal and an addition until that is repaired.
   - **Won't fix in 191:** a stored model whose marker of a path item's reference sits on
     a parameter the reference does not resolve to. The reader cannot build one. It is
     a question of whether the stored model's boundary checks coherence across fields
     at all, which it does nowhere today.

   **The picture's own, from the review of pull request 188. Not repaired.** The walk
   names a `format` by its value and does not look at the type beside it, so a format in a
   schema whose type it does not apply to (`format: uri` beside `type: number`, or with
   no `type`) is counted under its format row, though Appendix B.3 excludes that schema
   from the `format: uri` row. It holds for every format row, the number formats among
   them. Oak's uses of `format: uri` are all `type: string` alone. The repair, still to
   do, is in the walk: a format is named by its row only beside the type it applies to.

   **Settled without the owner, at the owner's word of 23 November.** Their approval of
   revision 0.10.1 did not say which of two variants it covered. Asked, they directed the
   seat to resolve it by the principles, strictly. The strict reading is the one
   recorded: a cell must not claim a class whose definition it does not meet, so the
   class carried with a declared limit stands, with the narrowed row.

   **State of unit 5 after pull request 184.** Done: the count of properties (182) and
   boolean schemas (184). Merged as 185: the refusal of `not`, `if`, `then` and `else`. Left:
   `const` and `enum` beside a keyword that also decides, in the Zod writer, with an enum
   member its type refuses; the keywords beside a `$ref`; and the OpenAPI writer's refusal
   of a boolean schema, below.

   **Found after the queue was written, and part of unit 5.** The OpenAPI writer refuses
   a boolean schema and says OpenAPI has none. OpenAPI 3.1 and 3.2 take their Schema
   Object from JSON Schema 2020-12, which has both, so a closed tuple (`prefixItems` with
   `items: false`) cannot be written back to OpenAPI today. It is refused, which is
   honest; writing it is the repair.

   What the sort says about the plan's own test: the first class is not empty, and not
   every row needs text, so the sorting bought an order. One of the five schema rows was
   the picture counting a use Oak does not make, the second time today; a cell that reads wrong for a document is checked against the document's own
   form before it is believed.

3. **Text for the owner goes through one round of hosted review first.** The draft's
   pull request is opened and its first review read before the owner is asked. Then one
   blocking question, short, asking for typed words that name the version.
4. **Beside those, in their waits:** the closed reading stated as the positions through
   which closing may descend, closing nowhere else, with the check over generated
   schemas that it never accepts what the source refuses, before any words on it; the
   JSON Schema Test Suite pinned as the source of composition cases; the review findings
   of 22 and 23 November turned into cases; a case for a property whose name every
   object inherits.
5. **Cut this plan to one statement of order.** Its history and its superseded orders
   move to a record, so that a change of order is made in one place.

What would show this wrong: a "repair now" draws a finding that it assumed a class no
row gives; or every row that is not right turns out to need text, so the sorting bought
nothing; or the round of review before the owner finds nothing on two amendments
running; or a cell that read right reads otherwise after a fix. Any of them is a step
back before more work.

## What this serves

- **Outcome.** Castr converts Oak's latest v1 document to Zod, TypeScript and endpoint
  definitions, right in every cell the picture has, and the specification says exactly
  what "right" is for every construct a valid OpenAPI 3.1 or 3.2 document can hold.
- **Impact.** The third-party generators in the Ecosystem repository can be replaced
  with nothing rewritten afterwards. The owner, 20 November 2026: "What I want is to not
  have to rework Castr if Oak adds an additional, valid field type to their spec".
- **Mechanism.** The specification is the only description of the destination, and it
  changes only by the owner's approval. The picture shows what Castr does against it,
  judged from outside Castr. The code is fixed until the picture reads right. The
  owner, 18 November 2026, asked for both halves: to define "what working and working
  well looks like, what correctness means", and to have "explored if we can reach that
  state in isolation". The amendment is the first half. N0 is the first act of the
  second.

## Who this is for

- **The Ecosystem repository's maintainers and its agents.** They replace three
  third-party generators and a layer of string rewriting with one tool whose output
  they do not have to patch. They feel it as generation that works on the document Oak
  serves that day, and as a refusal that says what and where when it does not.
- **A teacher or developer using Oak's curriculum tools.** They never see Castr. They
  get validators and types that agree with the API. This is a proxy claim: nothing here
  measures it.
- **The owner.** A destination that changes only by their word, and a picture they can
  read in one command to see how far the code is from it.
- **The next agent.** A plan and records that can be picked up cold.

## Where things stand on 22 November 2026

- Specification 0.8.0 is on `main` (merge `c320004f`): the reader's refusals
  (`NOT-READ`, SPEC-FV-1, SPEC-FV-2) and 3.0.x as a later capability. It is part one of
  three.
- The picture (`lib/tests-picture/`, `pnpm picture`, `pnpm test:picture`) has cells for
  315 rows in three columns and for whole documents (317 before the re-pin of N1).
- Castr refuses Oak's v1 document in every output. `pnpm picture` lists the rows Oak's
  document uses that are not right: 31 of 74.
- No commit has touched `lib/src` since 18 November (`git log --since=2026-11-18 --
lib/src` is empty). Every pull request since has been the picture, the specification
  or the record.

## Order, and whose it is

- **As of 23 November the order is N0, then the rest of N5.** The two rows the fix
  touches are classed in approved text (revisions 0.9.0 and 0.9.1), which is what the
  owner's "With the tables, in order" asked of them; the rest of the tables follows what
  stops Oak's document next. The points below are the record of how the order was
  reached, and where they say the fix waits on N5 they describe the state before that
  approval.
- **N4, N5, then N0 was the owner's**, 22 November, and is now N5, then N0 (the point
  after this one). After the trace of N0 the owner
  chose that the fix is built with its text ("Build with the text") and that the text
  for the two rows is carried in 0.8.1 ("Carry in 0.8.1"). Two attacks on the draft of
  0.8.1 then showed the two rows cannot be written there: they need words only part
  three defines. Asked where their text comes from now, the owner chose "With the
  tables, in order" (decision seventeen). So numbers come next, the tables class the two rows with every other, and
  the fix is built after the tables are approved. (When the owner chose, a draft of
  0.8.1 holding corrections alone stood before the numbers; it is withdrawn, as a later
  point here says.) This replaces "Fix first" and "Carry in 0.8.1" for where
  the fix sits. N0 waits on N5 ending with the two rows classed in approved text. If part three is
  withdrawn, or is approved without them, N0 does not start and where its text comes
  from goes back to the owner.
- **N4 then N5 was the owner's** accepted order for the amendment's remaining parts.
  On 22 November, after three drafts of part two failed, the owner was asked where
  numbers are written and answered "Whatever is best for strict correctness" (decision eighteen). The
  seat's reading by the strict lens: with the tables. So N5 carries numbers, and the
  order is N5, then N0. The measure is the owner's and the reading is the seat's: if a
  later fact shows another order is stricter, the seat changes it and says so.
- **N3 before N4 was the seat's** disposition (the matrix pass: one concern per
  change), and N3 is withdrawn by the seat, 22 November: four drafts were attacked and
  the last showed that the change of schema revisions cannot be written until N2's
  cells list what it does. Its corrections are carried by N7. N4 was then the next amendment and is withdrawn
  too; N5 is the next.
  Numbers share no clause with the reader's refusals; only landing is serial, because
  the approval check allows one approved text at a time.
- **N1 and N2 wait on nothing** and are not ordered between themselves: only SPEC-FV-1
  case 4 uses the publisher's schema, so N2 does not wait on N1. N1 is done. N2 is worked
  beside N5, and first wherever N5 waits on the owner. The todos' `depends_on` say the same.
- **N7 waits on N2, and is the seat's.** It is the three things on references
  that the drafts of 0.8.1 could not say exactly, the three rules that turn on which
  documents make up a description, and the corrections the withdrawn draft leaves. N2's
  cells give it a judge outside Castr. It is not ordered against N4 and N5; only landing is
  serial.
- **N6 waits on N0, N2 and N7.** What N0 learns is its main input, and N2's cells for
  what the reader refuses, with N7's text for references, are work the legs must hold. A leg whose "right" the
  tables define waits on N5; the others do not. N6 writes the legs; it does not by
  itself complete the course's PLOT todo, which keeps its own dependencies (PICTURE and
  CORPUS) and is marked complete in the course when they are.

## The steps

Each step has what it serves, when it is finished, and its size. A step that turns out
larger than its size is stopped and re-sized before it continues. Every step is
finished only when, besides its own condition, the thread record's "Step log" holds its
step-back answers and a row for each of its unknowns (see the two sections after the
steps). Each "finished when" is proved in the repository: by `pnpm test:picture`, by
the approval check (`pnpm --filter @engraph/agent-tools
validate-specification-approval`), or by the record.

### N0-FIX: what stops Oak's document

- **Serves.** "explored if we can reach that state in isolation". It is the first
  change to product code since 18 November. By the owner's word of 22 November it is
  built once part three is approved, as one change in which the picture's cells turn right.
- **What is known, checked on 22 November.**
  - Oak's document is refused at two response schemas (the 200 responses of
    `/lessons/check-restricted` and
    `/key-stages/{keyStage}/subject/{subject}/check-restricted` in
    `lib/tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json`). Each
    holds a schema-valued `additionalProperties` and a `propertyNames` in the same
    object.
  - What is right for `additionalProperties` in Zod is already specified: SPEC-P-1
    names the policy (constrained) and how Zod writes it (`.catchall`).
  - The model's type can hold it: `additionalProperties?: boolean | CastrSchema`
    (`lib/src/schema-processing/ir/models/schema.ts`).
  - The reader refuses it on purpose (`lib/src/schema-processing/object-semantics.ts`,
    called from the OpenAPI, JSON Schema and Zod parsers), under a rule that every
    object is closed, which SPEC-P-1 contradicts. About fifteen test files assert the
    refusal's message.
  - The model's own validator also refuses it
    (`lib/src/schema-processing/ir/validation/validators.schema.ts`, headed
    "boolean-only").
  - The Zod writer never writes `.catchall`
    (`lib/src/schema-processing/writers/zod/additional-properties.ts`), and it builds
    its output as text (`CodeBlockWriter`).
  - The TypeScript writer has no handling of `additionalProperties`, and throws on any
    `propertyNames` as impossible
    (`lib/src/schema-processing/writers/typescript/type-writer/fail-fast.ts`).
- **There is no prior work to build on.** Two branches of April 2026 had attempted this
  ("Support explicit additionalProperties honestly"). The owner ruled on 22 November that they be removed: "remove the april work, it is superseded and likely wrong". The fix is
  written from the specification and the picture, not from them. They are gone only when `git branch --list 'feat/explicit-additional-properties*'` and `git ls-remote --heads origin 'feat/explicit-additional-properties*'` both print nothing (the second asks the remote; a local listing can be stale). Until then neither `feat/explicit-additional-properties-2026-04` nor `feat/explicit-additional-properties-rebased` is read or merged.
- **Two outcomes older todos wanted, restated here.** W1-09 and W1-10 of the archived
  unmerged-work plan wanted a schema-valued `additionalProperties` read and written,
  and a recursive catchall written. Their instructions are void: they say to apply
  files and rewrite a test from the April branches, which are ruled removed and are not
  read. Only the two outcomes carry over, with this step's own tests and finish
  condition, and a schema whose `additionalProperties` refers back to itself is one of
  the cases this step's trace and tests cover.
- **What the first telling got wrong.** The seat told the owner the fix "does not wait
  on any part of the amendment", and the owner chose "Fix first" on that. A reviewer
  then showed it holds for the Zod column only. Fixing `additionalProperties` alone
  does not make Oak's document convert, because `propertyNames` stops the same two
  schemas, and two parts of the fix have no approved answer yet. The owner was told
  this on 22 November.
- **The five unknowns this step opened with, each now disposed.** The thread record's
  "Step log" has the row for each.
  1. Whether changing the model's validator is "the model changes" (SPEC-N-1): it is
     not; the validator is made to agree with the type the model already declares.
  2. What TypeScript writes for a constrained object: part three says (N5).
  3. `propertyNames` in Zod and in TypeScript: part three says (N5).
  4. The size of moving the Zod writer to syntax-tree nodes: the touched path moves,
     in one pull request.
  5. Whether a narrow amendment is the right instrument for 2 and 3: it is not. The
     owner first chose to carry the two rows in 0.8.1; two attacks showed they need
     part three's words, and the owner then chose "With the tables, in order".
- **Conditions on the building,** set by reviews on 22 November and recorded in the
  thread record's "Step log": the model's files and version are unchanged; every writer
  writes the construct or gives a located rejection, each proved from a model value
  with no reader; the validator's test is inverted first and the validator is shown to
  end on a schema that refers to its own parent; a schema-valued
  `additionalProperties` inside a branch of `allOf`, or beside `patternProperties`, is a
  located rejection until the specification says otherwise; and the picture gains a
  case for a constrained object that names no property beside its case for one that
  does.
- **Do.** The trace and the matrix are done. Once part three is approved: test first, the
  reader and the model's validator accept a schema-valued `additionalProperties`, and
  each writer writes what part three says, with new writer output as syntax-tree nodes. The
  picture's cells are the proof. The TypeScript writer today neither writes nor refuses
  `additionalProperties`: it writes the named properties and drops the rest, so the
  reader is not changed ahead of the writers; a constraint is never dropped silently
  (SPEC-PR-2). The tests that pin the old refusal change in the same commit.
- **What the trace found, 22 November.** The picture's columns are one module: every
  case generates the types and the Zod schemas together, and a refusal by either writer
  refuses both. So the Zod cell cannot read right while the TypeScript cell reads
  refused, which this step first asked for. The owner then chose that the fix is built
  with its text, and, after 0.8.1 proved unable to hold that text, that the two rows are
  classed in part three. The trace, the step back and the matrix rows are in the thread
  record's "Step log".
- **Finished when.** Part three of the amendment classes `additionalProperties` and
  `propertyNames` for the Zod and TypeScript outputs, and in one change: the reader and
  the model's validator accept a schema-valued `additionalProperties`; each writer
  writes what part three says, with new output built as syntax-tree nodes; the shared JSON
  Schema writer no longer narrows it; the picture's cells for the two rows read right
  in every column part three classes as carried, and are held by their tests; no cell that
  read right reads otherwise; Oak's whole-document line says exactly what stops it
  next, or that nothing does; and the thread record says what is fixed and what is not.
- **Size.** Sized at its start, from part three's text. The Zod side is one pull request by
  the scratch trial of 22 November (the thread record has it). If the whole step
  passes three pull requests, step back.

### N1-REPIN: the latest publisher schemas

- **Serves.** SPEC-FV-1 case 4 names the publisher's schema by revision, and 0.8.0
  names the revisions the picture pins, which are old.
- **Done on 22 November 2026.** The publisher's index is
  `https://spec.openapis.org/oas/`. The picture reads its rows from the latest revisions
  listed that day: for 3.1 the schema of 2026-11-05 and the vocabulary of 2024-11-10,
  for 3.2 the schema of 2026-11-12 and the vocabulary of 2026-02-26. It pins ten
  OpenAPI files (`lib/tests-picture/__fixtures__/definitions/provenance.json`): for each
  version the latest schema, its `schema-base`, the dialect and the vocabulary, and the
  schema that specification 0.8.0 names, which stays until an amendment names another. The
  dated 3.1 dialect and vocabulary replaced the undated `base` pair. The thread record's
  "Step log" has the matrix rows for those choices and the rows that changed.
- **For a later re-pin.** A newer revision is a new pin: it is added beside the old
  file, recorded in `docs/THIRD_PARTY_NOTICES.md`, and the old file stays until nothing
  reads it (the picture's README says so). `lib/tests-picture/rows/published-rows.ts`
  names the files read, and `lib/tests-picture/documents/rows-used.ts` holds what the
  document walker assumes about where a path item may be a reference; both are read
  again against the new revision and the text.
- **Finished when.** `pnpm test:picture` passes; every row that appears, disappears or
  changes is named in the pull request with the reason; each correction to the old
  schema is either still needed or removed, and what that does to the entry of
  SPEC-FV-2 on a Link Object's `body` (rule 7 in 0.8.0) is noted for the amendment that names the new revisions (N7, since N3's withdrawal).
- **Size, as it turned out.** One pull request of 25 files, 12 of them pinned
  definitions added or removed, and two pushes.

### N2-REFUSALS: cells for what the reader refuses

- **Serves.** 0.8.0 says what the reader refuses and nothing shows what Castr does
  there. Known by running it: Castr converts an OpenAPI 2.0 document, converts a 3.0
  document through a third-party rewrite, and stamps every document as 3.2.0.
- **Do.** One document for each case of SPEC-FV-1 and each rule SPEC-FV-2 lists, with
  the outcome decided outside Castr's reader, and Castr's outcome set against it. Until
  an amendment names others, case 4 is judged at the revisions 0.8.0 names. Each
  document for case 4 is also run at the latest revisions the picture pins, and a
  document whose outcome differs between the two is printed as such: that list is what
  N7 needs before it can name the new revisions. The withdrawn draft of 0.8.1 names, in
  its fourth review, the differences found so far. The 3.0 example
  documents read wrong, not converted.
- **The judge is chosen and proved first.** Ajv 8.20.0, the validator installed here,
  cannot judge the pinned schemas as published. Run on 22 November 2026 against the 3.1
  schema of 2026-11-05 and the 3.2 schema of 2026-11-12: a document whose
  `components.schemas` holds `{"type": "string"}` is refused with
  `unevaluatedProperties`, and one that holds `true` is refused with `type`; `{}`
  passes there and is refused at a Parameter's `schema`. Ajv honours a dynamic anchor
  only at a schema's root, and these schemas hold theirs under `$defs`. The schemas reach a Schema Object through `"$dynamicRef": "#meta"`. Before a
  cell is written, pick the validator by the matrix and prove it on those three
  documents and on one invalid Schema Object. Any earlier result in this repository's
  records that ran a document holding a Schema Object through Ajv is not evidence.
- **Where it stands, 22 November.** Two slices are merged.
  - _The judge_ (#166): `lib/tests-picture/refusals/judge.ts`, `@hyperjump/json-schema`
    1.18.1 over the pinned schemas, chosen after it and the Python `jsonschema` agreed
    on 186 outcomes. `pnpm picture` lists the 16 of 56 small documents that the
    revisions 0.8.0 names and the latest judge differently.
  - _Cases 1 to 4_ (#167): 29 inputs with the case decided outside Castr. Castr is
    right on 7, reads 7 it should refuse (OpenAPI 2.0 and 3.0.3 among them), refuses 11
    in words with no kind or case, and 4 are not decided.
  - _Remaining slices, each a pull request:_ case 5, which needs a resolver of
    references outside Castr; a judge outside Castr for each rule SPEC-FV-2 lists; a
    Schema Object against its dialect's meta-schema at the revisions 0.8.0 names (only
    the latest `schema-base` is pinned); a `$schema` below a component schema; the 2.0
    and 3.0.x documents of the example library.
  - _For those slices:_ write each expected outcome by hand before its judge exists.
    The decided column of #167 was generated from the decider's own output and read
    over, which is weaker.
- **Finished when.** `pnpm picture` prints a section for the reader's refusals; the
  cells are held by a test; the README says what is judged and by what.
- **Size.** One pull request, about ten files, two or three pushes. Before the first
  push, have the test reviewer (`test-reviewer` in this repository, `test-expert` in the Ecosystem repository) run inputs against any new reader: on the
  picture's type reader it found seven defects that way, and the hosted reviews then
  found four more.

### N3-CORRECTIONS: specification 0.8.1

- **Serves.** Things known when 0.8.0 was approved or found just after.
  1. Name the revisions N1 pins, and settle the entry of SPEC-FV-2 on a Link Object's
     `body` (rule 7 in 0.8.0) against them.
  2. List the rules read only in summary or reported by a reviewer: a security
     requirement names a declared scheme; a Link Object's `operationRef` and
     `operationId` identify an operation; a server variable's default is one of its
     `enum` values. Read each word for word from the published text
     (`https://spec.openapis.org/oas/v3.1.2.html` and `v3.2.1.html`, the latest the publisher's index lists) first.
- **Where it stands, 22 November.** The draft
  (`.agent/analysis-and-reports/amendment-corrections-draft-2026-11-22.md`) has had two
  attacks, and holds every finding. Three things follow.
  - The two rows that stop Oak's document are not in 0.8.1 (the owner's decision
    seventeen). The draft's clauses 5 and 6 come out; what was learnt about the two rows
    is input to N5.
  - What a reference is for case 5, that a reference's target must be valid for the
    place it is used, and what a failed fetch says are not in 0.8.1 either. Each was
    tried and was a list nothing forced complete. They are written from N2's cells,
    which give a judge outside Castr, as an amendment of their own after N2 (N7).
  - The corrections that remained (the revisions, cases 2 and 3, the list of
    SPEC-FV-2) were redrafted and attacked a third time, and broke in fifteen places.
    The redraft
    (`.agent/analysis-and-reports/amendment-corrections-redraft-2026-11-22.md`) holds
    every finding and where it went.
  - The seat had read the 3.2.0 text where the specification names 3.2.1. The 3.2.1
    text names the OpenAPI dialect by an address "of the form
    https://spec.openapis.org/oas/3.2/dialect/YYYY-MM-DD", which is what case 3 as
    approved says. Case 3 has no fault there and is not changed. From here the texts
    read are 3.1.2 and 3.2.1, the latest the publisher's index lists.
  - The fourth draft, in the same file, keeps a change only where 0.8.0 is false or out
    of date against a primary source and the correction needs no definition the
    specification lacks. That leaves the revisions named, the two entries of SPEC-FV-2
    the new revisions make untrue, one rule on a Server Variable Object, and one
    "Allowed" place on a Callback Object. Cases 2 and 3 are unchanged. The rules that
    turn on which documents make up a description go to N7; the unclear places in
    cases 2 and 3 go to N2's cells ("Review dispositions").
  - **Withdrawn, 22 November.** The fourth attack found that one sentence of the
    "Allowed" entry says two things, and that naming the new revisions changes which
    documents case 4 refuses, in both directions, with one change turning on a reading
    of the OpenAPI text that is the owner's. The second cannot be listed without a
    validator that judges the pinned schemas correctly, which N2 chooses and proves. No
    version 0.8.1 exists. The corrections are written from N2's cells in N7; the
    redraft file says what stands from the four drafts. Nothing was put to the owner.
- **What follows is how the step was to run. It is withdrawn; nothing below is to be
  done under N3.** The way an approved amendment lands still holds for N5 and N7.
- **Not in this step unless the matrix puts it there.** A sweep of every "MUST" and
  "MUST NOT" in the two texts. The owner's decision twelve already says what an
  unlisted rule costs: Castr reads the document, and a refusal it then gives counts as
  unbuilt until an amendment lists the rule. Completeness now is a choice to size, not
  a need.
- **Do (as planned).** A tracked draft beside the last one
  (`.agent/analysis-and-reports/amendment-part-one-draft-2026-11-22.md` shows the form:
  the before and after of each clause). One adversarial review before the first push,
  with the instruction that worked: "find a document that gets the design refusal and
  is really a defect". Then the owner's words, asked for once the findings are closed.
- **Finished when (as planned; it ended by withdrawal).** The owner's typed words name 0.8.1 and it is on `main` with the
  approval check passing, or the draft is withdrawn with the reason recorded.
- **How an approved amendment lands.** The specification cannot hold a draft: the
  approval check compares it with its latest approved record. After the owner's words:
  apply the draft's "after" text unchanged in wording; set the version and date in the
  front matter; run prettier; run the approval check and take the SHA-256 from its
  message (do not compute it by hand: the words `## Change log` also appear inside
  SPEC-CC-2, so a search for the heading finds the wrong place); add the change-log row
  with the owner's words exactly, the date and that hash; run prettier and the check
  again. Commit the specification alone, and the record in a commit of its own. Then
  search the repository for sentences the amendment makes false and correct or mark
  them in the same pull request.
- **Size.** First given as one pull request of three to five pushes. As it turned out,
  the record of the draft as attacked, with the owner's decision seventeen, landed as a
  pull request of its own (#163). The redraft with its attacks is a second pull
  request, merged before the owner is asked so that the text they read is on `main`;
  the landing of the approved text is a third. If either passes five pushes, step back.
  The 0.8.0 pull request took about ten.

### N4-NUMBERS: part two of the amendment

- **Serves.** The owner's decisions four and seven of 20 November: every integer is
  kept exactly in the model; Zod and TypeScript write `number`, and Zod asserts a safe
  integer, so a value too large is refused and never accepted rounded; the narrowing is
  stated in the run report, a TypeScript comment and a Zod annotation; a decimal with
  more digits than a JavaScript number holds is declared once per run.
- **Must also say.** From the matrix pass: a bound the safe range already implies adds
  nothing; a bound that excludes the whole safe range, and a `const` or `enum` member
  beyond it, accept no value; each is reported.
- **Touches part three in two places,** and each is settled by the matrix at this
  step's start: the picture's cell for a declared narrowing, and whether the Zod
  annotation needs the mark that part three defines. If either cannot be said without
  part three's vocabulary, that piece moves to N5.
- **Where it stands, 22 November.** Stopped at its third draft
  (`.agent/analysis-and-reports/amendment-part-two-draft-2026-11-22.md`). Three
  adversarial reviews found the drafts false on concrete cases in twelve, seven and six
  places; none found the owner's decisions wrong. The draft file says why a clause on
  numbers cannot yet be exact alone, where each finding goes and what stands. Where
  numbers are written next is the order of the plan and was put to the owner by
  question prompt, with three options: with the tables; after the fix; again now. The
  owner answered "Whatever is best for strict correctness" (decision eighteen). By the strict lens that
  is with the tables: three of the five causes are words part three defines, a clause
  written before them rests on nothing, and one written after the fix leaves the
  integer rows open while code changes against the tables. Part two is withdrawn as a
  part of its own and N5 carries numbers. Oak's document states no integer, no `int64`
  and no `multipleOf`.
- **Before a reviewer sees any further draft, here or in N5 and N7:** run each sentence
  against the composition cases (`oneOf`, `not`, `allOf`, `anyOf`, a list of types, a
  `$ref`, a parameter, a document read from YAML). Both amendments that ended on 22
  November with no text were drafted by reading a rule's consequences and broken by a
  reviewer running them.
- **Finished when.** As N3, for the version this part carries.
- **Size.** One pull request, three to five pushes.

### N5-TABLES: part three of the amendment

- **Serves.** SPEC-N-5 is open: the scope-and-fidelity tables for the pairs of
  SPEC-C-1. The owner's decisions one, two, three, eight and nine give the vocabulary:
  a fifth class, outside the target, barred from schema keywords; a Zod check Castr
  writes is carried and marked; an unknown `format` is carried and reported; the
  endpoint definitions are a third column; four declarations the parser spends have a
  sixth outcome, read.
- **Carries numbers.** This is the seat's reading of the owner's answer of 22 November
  (decision eighteen: a measure, strict correctness, not a choice of option), set out
  under "Order, and whose it is". The owner's decisions
  four and seven are written here, with what they need: the class of a narrowed
  integer; the form of the annotation that states the narrowing; how a parameter's text
  becomes a number; what SPEC-G-4 excuses and SPEC-G-5 samples; and the rule for
  writing an integer under `oneOf` or `not`, where asserting the safe range widens. The
  withdrawn draft of part two holds what stands and every finding. It also says what
  section 3 and SPEC-P-5 mean for a document given as a value, whose numbers are
  JavaScript numbers before Castr sees them. Run each sentence
  against the composition cases before a reviewer sees it (see N4).
- **Do.** The picture's proposals (`lib/tests-picture/rows/`) are the first draft of
  the tables. From the matrix pass: the three discriminator rows are carried by
  companion for TypeScript; `$id`, `$anchor` and `$defs` stay carried as structure,
  shown as a type exported under the name. No rule quantified over a list that nothing
  forces to be complete.
- **Its first piece is the vocabulary and the tables for schema rows,** starting with
  `additionalProperties` and `propertyNames`, the two rows that stop Oak's document:
  Castr refuses the schema-valued `additionalProperties` first, and with that alone
  fixed `propertyNames` stops the same two schemas (N0).
  This is the seat's order, set at the step's opening on 22 November after a Cricket
  panel of eight returns, every one of which gave it: those tables do not wait on the
  public surface, and they are what N0 waits on. In Oak's document `propertyNames`
  holds `{"type": "string"}` and `additionalProperties` holds a string with an `enum`
  of two strings (computed, 22 November); neither holds a number, `oneOf` or `not`, so
  classing them for what Oak states needs no word of the numbers text. The piece's
  boundary: every schema row except those whose class turns on a number, which are left
  to the numbers part and named in the piece's draft. To start from: `type: integer`,
  `type: number`, the numeric values of `format`, and `minimum`, `maximum`,
  `exclusiveMinimum`, `exclusiveMaximum` and `multipleOf`. A row such as `const` or
  `enum`, which can hold a number among its values, is classed in this piece for values
  that are not numbers, and its draft says so. The piece is a part of part three that can be
  approved alone. Before a reviewer sees a sentence of it, the sentence is run against
  the composition cases (see N4).
- **The design of SPEC-N-4 runs beside it and never ahead of it in the landing queue.**
  The 56 Zod cells for rows outside a schema need the form of addressing a validator,
  which is the public surface and is not designed. In a pull request of its own: read
  how the Ecosystem repository uses the output, ask its seat for facts, write the
  design as a tracked draft, have it attacked, and bring it to the owner as an
  amendment. The tables for those 56 cells follow it.
- **N0 does not wait on the whole step** (changed on 23 November). It waited on approved
  text for the rows it touches, which revisions 0.9.0 and 0.9.1 gave. The sentence that
  stood here said the fix waits on every part of this step; that was the seat's
  stretching of decision eighteen and is withdrawn.
- **Finished when.** As N3, for the version this part carries, with the tables in the
  specification and the picture's proposals computed from them and not kept beside them.
  Where N6 has already written legs, they are read again against the approved tables
  in this step's pull request, and any leg whose exit state a table changed is
  corrected in the course.
- **Size.** The largest step: 315 rows in three columns. At least two pull requests.
  Size it at its start with what is known then.

### N7-REFERENCES: references across documents

- **Serves.** The corrections to part one that the withdrawn draft of 0.8.1 leaves
  (`.agent/analysis-and-reports/amendment-corrections-redraft-2026-11-22.md` says what
  stands and what each review found): the schema revisions named, with the list of
  documents whose outcome under case 4 changes and the owner's reading of each change
  that turns on the text; the two entries of SPEC-FV-2 the new revisions make untrue;
  the rule on a Server Variable Object's `default`; the "Allowed" place for `x-` fields
  of a Callback Object. And three corrections that the earlier draft tried and could not
  state exactly (its record is
  `.agent/analysis-and-reports/amendment-corrections-draft-2026-11-22.md`, "Deferred"
  and both reviews): what a reference is for case 5 of SPEC-FV-1; that a reference's
  target, in the document or another, must be valid for the place the reference stands,
  and that cases 1 to 3 apply to every document read; and what the rejection says when
  a referenced document cannot be fetched. With them, three rules the OpenAPI text
  states and no schema holds, which cannot be listed in SPEC-FV-2 until the text says
  which documents make up a description: a security requirement's name corresponds to
  a declared security scheme (and in 3.2 may be a URI); a Link Object's `operationId`
  is that of an operation; a 3.2 Tag Object's `parent` names a tag and no chain of
  parents returns to its start. The redraft of 0.8.1 has each sentence word for word in
  its third review.
- **Do.** Write it from N2's cells, which decide each case outside Castr. Known hard
  places, from the reviews: a discriminator `mapping` value that is both a schema name
  and a relative URI reference, which the 3.2 text calls implementation-defined; a
  `$ref` written as data; a 3.2 security requirement name that is a URI; a Link
  Object's `operationRef`, which "MUST point to an Operation Object"; a target inside a
  file with no `openapi` field. A tracked draft, attacked before the owner sees it, as
  N3.
- **Finished when.** As N3, for the version this amendment carries.
- **Size.** One pull request for the draft and its landing. Size it at its start from
  N2's cells.

### N6-PLOT: the remaining legs

- **Serves.** The course's PLOT todo. The picture's cells that are not right are the
  work; this step orders what N0 leaves.
- **Do.** Write the legs into the course, each with an observable exit state read from
  the picture. Inputs: what N0 found; three of Oak's rows read wrong in the Zod column
  (`const`, `format: uri`, `false` as a schema) and one is missing (`default`); the
  reader converts what 0.8.0 refuses; the defects the reviews of part two found in what
  Castr writes for numbers and in the reference validator ("Review dispositions"). Say where the model's design (SPEC-N-1) is done:
  the course says the model changes only after that design is an approved amendment,
  and no step here produces it. Have the `assumptions-expert` reviewer read the legs
  before the first runs.
- **Finished when.** The course holds the legs and the owner has seen their order.
- **Size.** One pull request to the course.

## Stepping back to assess value

This is a requirement of the plan. Use `metacognition` to look at the work and
`proportionality` to size it. Use the `cricket` panel at the start of N0, N3, N5, N6
and N7, and whenever a step back leaves doubt; not at every step back.

**When.** Before the next action, at each of these:

- the start of each step, and its end;
- a pull request reaching its fifth push;
- a step passing the size it was given.

**Ask, and write the answers under "Step log" in the thread record, dated, a few lines
each:**

1. Which sentence of "What this serves" does the step in hand move, and how would a
   reader of `pnpm picture` see it?
2. What has changed for Oak's document since the last step back? Steps N1 to N5 change
   nothing for it by their nature. The owner knows that the amendment's three parts come
   before the fix and chose it on 22 November. If two steps in a row end with nothing changed for Oak's
   document, say so to the owner in plain words before the third starts.
3. Is the step still the size it was given? If not, is it one step or two?
4. Is anything being built to check the work that is larger than the work?
5. What would be lost if the step stopped here?

**What the first reviewers of this plan found,** as the first entry: a conscience check
on 22 November called the plan's first form drifting, since none of its steps changed
product code and the owner's own words asked for reaching the state to be explored.
The owner then put the fix first.

## Running the decision matrix on unknowns

Separate from stepping back, and also a requirement. An unknown is anything the work
depends on that no record answers. Some are decided and some are found by doing; only
the first kind goes through the matrix.

**When.** At the start of each step for the unknowns listed under it, and at once for
any new one met during a step.

**How.** As the Ecosystem repository's `principles.md` says under "Decision Lenses":

1. If the question is not yet formed, or its options may be the wrong options, run
   `concept-exploration` first.
2. Size it with `proportionality`: is it this step's question, and at what level is it
   answered?
3. Apply the five lenses in order, and stop at the first that settles it:
   architectural excellence; strict, everywhere, all the time; could it be simpler
   without losing quality; would it be simpler if the system changed; user value.
4. Record the question, the lens and the disposition as a row under "Step log" in the
   thread record, in the form of the matrix pass of 22 November.
5. Take to the owner only what the lenses do not settle, or what is theirs by its
   nature: a change to the specification's text, product scope, the order of the plan.
   Ask through a question prompt, with enough context to decide without the history,
   and with no recommendation attached to an option. Read the record before asking.

**Two cautions from 22 November.** A disposition is a hypothesis until it has been
attacked: the seat settled one question by a lens (drop the schema revision from the
specification) and two reviewers reversed it within the hour. And a fact told to the
owner is checked to its edges first: the seat told the owner a fix did not wait on the
amendment, the owner decided on it, and a reviewer then showed it held for one column
of three.

**Unknowns to decide by the lenses.**

| Step | Unknown                                                                                                                                         |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| N0   | Nine rows disposed on 22 November in the thread record (the five listed under N0 and four found by the trace); any new one met when it is built |
| N1   | Whether the picture pins `schema-base` as well as `schema`, and dated revisions in place of `base`                                              |
| N2   | What decides a reference's target outside Castr, across files                                                                                   |
| N2   | Whether a document Castr converts today and 0.8.0 refuses is a cell of its own or the existing "wrong"                                          |
| N7   | What makes the list of documents that differ between revisions enough to name new revisions: the 16 of 56 in the picture are the ones tried     |
| N7   | Whether a rule that differs between 3.1 and 3.2 is one entry or two                                                                             |
| N7   | Whether the sweep of every "MUST" belongs in this step                                                                                          |
| N5   | What the picture's cell for a declared narrowing is called and how it is judged (from N4; a first disposition is in the thread record)          |
| N5   | The form of addressing a validator (SPEC-N-4), designed beside the step's first piece and landed after it                                       |
| N5   | How the tables are held so that the picture's proposals are computed from them                                                                  |
| N5   | What the mark on a Zod check Castr writes is, given that reading Zod is not designed (SPEC-N-3)                                                 |
| N6   | Where the model's design (SPEC-N-1) is done                                                                                                     |
| N6   | The seven rows with no second judge: which validator or which text judges each                                                                  |
| N7   | What a discriminator `mapping` value is read as when it is both a schema name and a relative URI reference                                      |
| N7   | Whether a target is judged by the schema of the place the reference stands, and what that is for an `operationRef`                              |

**Unknowns found by doing,** recorded when found and not run through the lenses: which
rows change under the latest revisions (N1); how many more word-only rules the two
texts hold (N7, since N3 is withdrawn); what the trace of Oak's two schemas shows (N0).

## Review dispositions

Findings from the adversarial review of part one's first draft that 0.8.0 did not
settle and no record disposed of. Each gets a disposition, by the matrix, before the
step it names starts.

| Date       | Source                   | Finding                                                                                                                                                                                                                                                                                                                                                                               | Step                                                                                                                                                       |
| ---------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-22 | Adversarial review, #156 | A reference into another file that has no `openapi` field (`lib/examples/openapi/multi-file/main.yaml`): is that file read, and as what                                                                                                                                                                                                                                               | N2                                                                                                                                                         |
| 2026-11-22 | Adversarial review, #156 | What counts as a reference for case 5: a link's `operationId`, a discriminator's `mapping` value, a security requirement's name                                                                                                                                                                                                                                                       | N7                                                                                                                                                         |
| 2026-11-22 | Adversarial review, #156 | A reference written as data, such as a property named `$ref` or a `$ref` inside an example, must not be followed                                                                                                                                                                                                                                                                      | N2                                                                                                                                                         |
| 2026-11-22 | Adversarial review, #156 | A network or file failure while reading a referenced document makes the refusal differ between runs (SPEC-PR-4)                                                                                                                                                                                                                                                                       | N7                                                                                                                                                         |
| 2026-11-22 | Adversarial review, #156 | A version such as `3.1.0-rc1` matches the publisher's pattern: case 2 says the pattern decides, so it is read; a cell shows it                                                                                                                                                                                                                                                        | N2                                                                                                                                                         |
| 2026-11-22 | Adversarial review, #156 | A document with both `swagger` and `openapi` fields states two versions                                                                                                                                                                                                                                                                                                               | N2                                                                                                                                                         |
| 2026-11-22 | Adversarial review, #156 | YAML that parses differently between libraries (merge keys, duplicate keys, `openapi: 3.1` read as a number): who decides well-formedness                                                                                                                                                                                                                                             | N2                                                                                                                                                         |
| 2026-11-22 | Adversarial review, #156 | JSON Schema that Castr writes declares the format-assertion vocabulary, so its `$schema` may be one case 3 refuses on reading back                                                                                                                                                                                                                                                    | N5                                                                                                                                                         |
| 2026-11-22 | Adversarial review, #156 | A nested `$schema` naming another dialect inside a 2020-12 schema: which meta-schema judges it, and where each dialect's judgement stops                                                                                                                                                                                                                                              | N2                                                                                                                                                         |
| 2026-11-22 | Hosted review, #156      | The resolved target of a reference must be valid for the place it is used                                                                                                                                                                                                                                                                                                             | N7                                                                                                                                                         |
| 2026-11-22 | Third review of 0.8.1    | A 3.2 document that names `https://spec.openapis.org/oas/3.1/dialect/base`, which the 3.2.0 text names and the 3.2.1 text does not                                                                                                                                                                                                                                                    | N2                                                                                                                                                         |
| 2026-11-22 | Third review of 0.8.1    | Case 3's "at any revision" reaches dialect addresses the publisher does not serve                                                                                                                                                                                                                                                                                                     | N2                                                                                                                                                         |
| 2026-11-22 | Third review of 0.8.1    | Case 3 gives no address for Draft 2020-12: a trailing `#`, the `http:` form, a value that is not a URI                                                                                                                                                                                                                                                                                | N2                                                                                                                                                         |
| 2026-11-22 | Third review of 0.8.1    | A `$schema` key that is data (a discriminator's `mapping`, an extension's value) or stands where no schema resource root is                                                                                                                                                                                                                                                           | N2                                                                                                                                                         |
| 2026-11-22 | Third review of 0.8.1    | Case 2: a number for `openapi` is refused by `type`, not the pattern; "a 3.0.x document" is not defined                                                                                                                                                                                                                                                                               | N2                                                                                                                                                         |
| 2026-11-22 | Third review of 0.8.1    | Fields a schema refuses where the text says only that they "apply" elsewhere: `allowReserved` on a header (read at 0.8.0's 3.2 revision, refused at the latest), `bearerFormat`, `scheme`, `style` or `explode` beside `content`                                                                                                                                                      | N2                                                                                                                                                         |
| 2026-11-22 | Third review of 0.8.1    | Which revision of a dialect's meta-schema judges a Schema Object: 0.8.0 names none                                                                                                                                                                                                                                                                                                    | N2                                                                                                                                                         |
| 2026-11-22 | Fourth review of 0.8.1   | Every document whose outcome under case 4 differs between the revisions 0.8.0 names and the latest                                                                                                                                                                                                                                                                                    | N2                                                                                                                                                         |
| 2026-11-22 | Fourth review of 0.8.1   | A reference whose target is inside an `x-` field of a Callback Object; a Callback Object key that begins `x-` and is also an expression                                                                                                                                                                                                                                               | N7                                                                                                                                                         |
| 2026-11-22 | Third review of 0.8.1    | Which document's Components Object, operations or `tags` a name is resolved in, for the three rules N7 now carries                                                                                                                                                                                                                                                                    | N7                                                                                                                                                         |
| 2026-11-22 | Third review of part two | Zod's `multipleOf` has a tolerance that grows with the value divided by the step, so where that ratio is large it accepts a value that is not a multiple: `z.int().multipleOf(3)` accepts 9007199254740991 and `multipleOf(7)` accepts 4503599627370497, while `multipleOf(1e15)` refuses `1.2e15` and `multipleOf(1000)` refuses 9007199254740991. Castr's output widens there today | N6                                                                                                                                                         |
| 2026-11-22 | Reviews of part two      | Dropped today and written as `z.int()` or `z.number()` alone: a `maximum` in a typeless `allOf` branch, a bound beside a `$ref`, a `const` of 9007199254740992, a `not`. `int64` is written as `bigint`                                                                                                                                                                               | N6                                                                                                                                                         |
| 2026-11-22 | Reviews of part two      | The reference validator refuses 0.3 as a multiple of 0.1, accepts `1e19` as an `int64` and accepts an infinity: the proof of SPEC-G-4 needs a reference that decides those as the source does                                                                                                                                                                                         | N6                                                                                                                                                         |
| 2026-11-22 | Reviews of part two      | A narrowed integer has no class; the annotation that states the narrowing has no form; a parameter's text becomes a number by no clause; a place that cannot be written soundly has no kind of rejection that fits                                                                                                                                                                    | N5, with numbers wherever the owner puts them                                                                                                              |
| 2026-11-22 | Reviews of part two      | Numbers in a JSON document Castr reads have been through the parser, against section 3 and SPEC-P-5 (a bound of `9223372036854775807` arrives as 9223372036854775808)                                                                                                                                                                                                                 | N6 for a file; N5 for a document given as a value, in the text that carries numbers, since no reader can make that exact and the specification must say so |

## What is not in this plan

- The example input library ([its plan](../active/example-input-library.md)) continues at EC-1 and
  is not ordered here.
- HOME and MOVE stay in the course. Nothing moves until the picture reads right.
- Kinds for the refusals of a JSON Schema reader and of a Zod reader: written by the
  amendment that opens the capability needing them.
- The model's design (SPEC-N-1): its plan is [model-design.md](model-design.md).

## Risks

- **Review rounds on documents cost more than the documents.** The 0.8.0 pull request
  took about ten pushes, each behind a gate of several minutes. A draft that is
  attacked before its first push costs fewer.
- **A record written from memory is wrong.** Three times in three days a sentence about
  the specification or the code was written without reading it. Read, then write.
- **A push gate must have a quiet tree.** Write nothing in the tree while a push runs.
- **The hosted review of a head commit may report "failed".** That is not "completed";
  #155 was merged that way and the owner was told.
- **N0 touches code that about fifteen test files pin.** A test that asserts the old
  refusal is a test of a rule the specification contradicts; it changes with the code,
  in the same commit, and is not deleted to make a gate pass.
