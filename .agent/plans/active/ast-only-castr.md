---
title: AST-only Castr — from its present state to ready for integration into OCE
status: paused
lane: active
created: 2026-12-18
last_updated: 2026-12-23
destination: docs/SPECIFICATION.md
owner_directive: >-
  Owner, 2026-12-18: "Plan how to bring Castr into the proper state for integration
  into OCE, with ONLY AST based approaches, review the existing plans, improve them
  where appropriate." The whole brief is under "The owner's brief, verbatim".
todos:
  - id: LANE-U
    content: 'Unblock: dependency alerts cured, instruments built, records true'
    status: in_progress
    depends_on: []
  - id: LANE-P
    content: 'Prototype: one Oak operation, then all of Oak v1, through the candidate model'
    status: in_progress
    depends_on: []
  - id: LANE-A
    content: 'Amendment: specification 0.12.0 approved in the words of the owner, then the second version (wave A-6)'
    status: in_progress
    depends_on: [LANE-P]
  - id: LANE-S
    content: 'Spine: new core workspace, rules, reader frame, proof harness'
    status: pending
    depends_on: [LANE-A]
  - id: LANE-F
    content: 'Families: every schema form and operation Oak v1 uses, all outputs, proved'
    status: pending
    depends_on: [LANE-S]
  - id: LANE-R
    content: 'Rehearsal: the whole OCE build proved on Castr in a local clone'
    status: pending
    depends_on: [LANE-F]
  - id: LANE-X
    content: 'Swap: the new core replaces the old in one landing'
    status: pending
    depends_on: [LANE-F]
  - id: LANE-T
    content: 'Totality: no NOT-YET-BUILT reachable'
    status: pending
    depends_on: [LANE-X, LANE-A]
  - id: LANE-Z
    content: 'Zod read and OpenAPI written; instruments and clauses now, the rest in step 6; no lane waits for it'
    status: in_progress
    depends_on: []
  - id: LANE-M
    content: 'Move: Castr in OCE, under the rules of OCE'
    status: pending
    depends_on: [LANE-R, LANE-T]
  - id: LANE-O
    content: 'Cutover: OCE has no other source of OpenAPI'
    status: pending
    depends_on: [LANE-M]
---

# Castr: from its present state to ready for integration into OCE

**Status: approved by the owner on 18 December 2026, in the session, and paused at the owner's word of 19 December 2026
until the planning definitions and skills are in place ("State", under "Order"). Not checked by Fable; nothing had been
run when it was written.**

Part A is the plan. Part B is the evidence. Part C holds every sub-plan, lane by lane. Part D holds what is carried from
the plans this one replaced. This is the repository's copy: security detail that is not yet cured, and where the planning
session kept its working files, are held by the Coordinator and supplied in the unit's brief.

This is the living plan. It is corrected in place as units report, and leaves no old statement beside the new.

## Part A. The plan

### Context

Castr is to be a strictly typed compiler-decompiler for data-shape definitions (OpenAPI, Zod, MCP
tool definitions, JSON Schema, others later). Its first application is replacing OCE's OpenAPI
reading code and libraries. It was built the wrong way: output is assembled as text, and the model
is shaped by OpenAPI. The outcome wanted: an AST-only Castr that OCE can adopt as its only source of
OpenAPI functionality.

### The owner's brief, verbatim (18 December 2026)

> […] this is the Castr work. The intent is to build a strictly typed compiler-decompiler for data shape definitions, be they OpenAPI, Zod, MCP tool definitions, JSON Schema, and in future other formats as well.
>
> Castr must use AST based approaches, not string manipulation. Earlier efforts took the wrong direction and so there is extensive string manipulation in Castr which must be replaced with AST based approaches.
>
> Although Castr will be a general compiler-decompiler, its first application will be to replace the OpenAPI reading code and libraries in OCE, as well as some other code for e.g. the SDK generation, the HTTP client generation, the MCP tools specification generation, including input and output schemas, Zod validators for input, etc. Not all of that functionality needs to be in Castr itself, it can be in other OCE workspaces, but Castr must support those applications. When Castr is ready and integrated, OCE will have no other source of OpenAPI functionality except via Castr.
>
> There are existing plans to achieve this, they made need updating or correcting.
>
> Plan how to bring Castr into the proper state for integration into OCE, with ONLY AST based approaches, review the existing plans, improve them where appropriate. The plan must include sub-plans, each of which covers a small, precise, bounded piece of work with clear, explicit and well defined completion criteria. Each subplan must be achievable, success must be measurable by metrics created at plan writing time. All plans and sub-plans must include regular non-optional checkpoints for stepping back /step-back . Each sub-plan must be achievable in under 20 minutes, if any plan is not, break it down by conceptual boundaries into at least two plans, continue that process until every plan is under 20 minutes. Where plans can be made safe to run in parallel that should be priotisied.
>
> This session is coordination and planning, all work must be carried out by subagents, included detailed planning work. All work, including planning, must be reviewed by appropriate subagents as defined in OCE.

Skills named with it: ultrathink, oak-metacognition, oak-free-play, oak-checkpoint, oak-reason,
oak-user-value, oak-proportionality, step-back, oak-plan, oak-structured-inquiry. All are loaded;
use the OCE copies (owner, 22 November).

### Owner's ruling, 18 December 2026 (recorded 21:58:37 UTC)

> OCE will move to v1 before integrating Castr, but it is necessary to bring Castr to an appropriate state first, so we will not wait for OCE

So: Castr is built and proved against Oak's v1 only. No Castr sub-plan depends on OCE's v1 move
(`migrate-to-curriculum-api-v1`); only the OCE cutover does. That move is OCE's own work and is not
in this plan.

### Strategy

The strategy was challenged by two OCE reviewers (architecture-expert-fred, assumptions-expert), and the whole plan
by six more (architecture-expert-betty, test-, type-, mcp-, config- and assumptions-expert), all on Opus; it is
corrected from their findings, and two of them confirmed the corrections; their last findings are in too, without a
further check. No test or gate had been run when the plan was approved; what
has run since is under "Order". **Not checked by Fable.** Building
the prototype does not wait for that check; asking for approval of the specification does.

1. **Build a new core beside the old on one unmerged branch; swap it whole.** Old and new never import
   each other. The old core, its tests, and the MCP and Markdown writers go in the same landing.
   `replace-dont-bridge` forbids both paths on `main`; specification section 11 puts the deletions there.
2. **Prove the model by running it, then ask for approval.** SPEC-N-1 and section 12 forbid product code
   that assumes an unapproved model, even unmerged. A runnable prototype on `design/model-prototype`,
   read by nothing in `src`, is allowed. It starts with one Oak operation, document to compiled output.
3. **One specification, approved in two versions.** The first (0.12.0) comes with that evidence: N-1 (model), N-2
   (seams), N-4 (public surface), the N-5 rows Oak needs, every string kept as text, every file allowed to read
   characters, the checks the swap changes, section 10's "early in the course", the by-value closure and new G-4
   method, SPEC-P-3's dialect address for embedded schemas, what SPEC-G-2 covers, and the SPEC-C-1 additions below.
   The second holds the rows for the rest of OpenAPI, because SPEC-N-5 admits rows only by amendment.
4. **Spine first, then construct families and document boundaries in parallel.** Every unbuilt kind
   starts as a located `NOT-YET-BUILT`. Each family owns its own files.
5. **Zero string manipulation in the new core from its first commit**, held by a type-checked rule. The owner,
   19 December 2026: "Generally please remain strict, no string manipulation for compilation-decompilation".
   Only named grammar parsers may tokenise. No string repair in old code that will be deleted.
6. **Independent proof.** Sampling against ajv, and exact type identity, because each misses faults the other
   catches. Assignability both ways is not enough: two reviewers showed that it misses a dropped optional key and `any`. Each unit breaks its writer on purpose and must see a failure. The picture's
   judge parses with `yaml`, so the new reader uses `js-yaml`.
7. **Author in parallel, land through one integrator.** One worktree per author, no shared files in a
   wave, or one chain of units for each shared file; whole-repository gates one at a time. OCE takes one pull request at a time, so cutover is serial.

**Additions to SPEC-C-1, following from the brief** (for the owner to see when approving this plan):

- `openapi3-ts` is removed too, and no OCE code outside Castr reads an OpenAPI document's structure.
- OpenAPI to JSON Schema 2020-12 **output** comes forward from SPEC-C-2, because OCE needs it for MCP
  input and output schemas. Zod **input** and OpenAPI output come forward too, as lane Z. JSON Schema
  input stays in the later capability. TypeScript is never an input. The owner, 19 December 2026: "Castr is about schemas
  for data transmission and reception, not just any description of shape."
- MCP tools are assembled in an OCE workspace from Castr's output. Reading or writing a whole MCP tool
  definition as a format comes later; the model must leave room for it.

**What is lost at the swap:** Zod and JSON Schema input (with the published `./parsers/zod`), OpenAPI
writing, and saving a model to disk. Zod input and OpenAPI writing return
with lane Z, the rest with the later capability. OpenAPI 3.0.x input is refused, as
section 6 already says. Also, 72 of the 143 picture cells right today use constructs Oak's v1 never uses (`allOf`,
`pattern`, date formats, XML and others): they read as located `NOT-YET-BUILT` from the swap until lane T's first wave
and are all back before Castr moves. OCE uses Castr for none of this today.

### Order

| Step | Lanes, in parallel                                                                                                           | Outcome                                                                                                                                      | Waits for                                       |
| ---- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| 1    | U Unblock; P Prototype; R1 bench and v1 baseline; EC example library; Z0 and ZA, the instruments and clauses for reading Zod | Dependency alerts cured; instruments built; the example library pinned; one Oak operation, then all of Oak's v1, through the candidate model | Nothing, but nothing merges to `main` before U1 |
| 2    | A Amendment, drafted from P-5; the model-free half of S, written early                                                       | Specification 0.12.0 approved                                                                                                                | P, then the owner's typed words                 |
| 3    | S Spine; M2 OCE's texts made true                                                                                            | New core workspace, rules, reader frame, proof harness                                                                                       | A                                               |
| 4    | F Families, then R2 rehearsal patches from wave F4                                                                           | 18 of 18 schema forms, 32 of 32 operations, all outputs, proved on Oak's v1                                                                  | S                                               |
| 5    | T0 instruments, then X Swap; A-6 second version                                                                              | New core replaces old in one landing                                                                                                         | F, and R2's step back                           |
| 6    | T Totality (T1 first); Z, Zod read and OpenAPI written; R3 whole rehearsal                                                   | No `NOT-YET-BUILT` reachable; OCE's whole build proved on Castr; no step waits for Z                                                         | X, A-6                                          |
| 7    | M Move                                                                                                                       | Castr in OCE, under OCE's rules                                                                                                              | R, T                                            |
| 8    | O Cutover                                                                                                                    | OCE has no other source of OpenAPI                                                                                                           | M, and OCE's own v1 move                        |

**State, 19 December 2026: paused at the owner's word.** The owner, that day: "Yes to pausing the Castr work until we
have the planning capabilities in place, but bring what you are doing to a safe and sensible stop and write up the
results". Those capabilities are definitions and skills for strategic, delivery and work plans. No unit is running, and
none starts until they are in place.

On resuming, this plan is first read against those definitions and its part still to do is rewritten. Then come wave
P-14, the type reviewer's second look and A3a, in that order.

- **Merged:** U1 (#213), U2 and U5 (#218), U3 and U4 (#219), U6 to U11 (#214), U12 and U13 (#216), and wave T-EC (#217).
- **Done:** R1.1, R1.2 and R1.5. The report of what v1 breaks in OCE is `.agent/analysis-and-reports/oce-v1-baseline.md`.
- **Lane P:** waves P-0 to P-13 are closed, on `design/model-prototype` at `6ef235ae`. All of Oak's v1 goes through the
  candidate model. The three attacks of wave P-10 found two cases that changed the model's structure, both with OpenAPI, and
  wave P-11 cured what they found. A review of the model's types then judged it fit with named changes, which P12 and wave
  P-13 made. Wave P-14 is not started: faults that writing the specification's text found. A path that does not begin
  with `/`, and two paths alike but for the names of their variables, still pass, and a writer does not yet check the
  model it is given.
- **Lane A:** every clause and row of 0.12.0 has a draft, in `.agent/analysis-and-reports/amendment-0.12.0/`. The drafts are
  not one text, not reviewed and not approved. The README there says what wave P-14, the second look and A3a take up.
- **Lane Z:** Z01, Z02, Z04a, Z04b and Z05 are done, on the prototype's branch.
- **Not started:** U14, the lanes after A, and the rest of lane Z.

U14 (the other SonarCloud issues) is off this path, and is done before step 7.

Lane Z is in this plan by the owner's words of 19 December 2026: "Agreed on moving Zod -> OpenAPI up into the current
high-level plan and creating subplans for it". Repeatable round trips are a later feature, on
[a page of their own](../future/repeatable-round-trips.md).

**Castr is in the state this plan is for at the end of step 6.** Steps 7 and 8 are the integration itself.

**Size:** 419 sub-plans, counted by their rows, none estimated above 18 minutes: 4,904 minutes, about 82 agent-hours of
authoring in all. Lane Z is 83 of them and about 15 of the hours; its own table also gives totals with checks and
commits. The eight pull requests of wave O-2 carry work already counted in lane R and have no estimate of their own. With every
wave fully parallel, the longest units in series from P-0 to the end of X add up to about 9 hours; hooks, pushes, CI,
review and your approvals come on top, and fewer authors at once makes it longer. All are untimed guesses, resized after
the first two units. Two rows (T4.n, R3.1n) are placeholders: their sub-plans are written when a run shows the causes.

### The measures

| Measure                                                          | Today                     | Target                                                                                         | Read by                                                                                  |
| ---------------------------------------------------------------- | ------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Open dependency alerts                                           | 0 (7 on 18 December 2026) | 0                                                                                              | `gh api 'repos/EngraphCode/castr/dependabot/alerts?state=open&per_page=100' --jq length` |
| Open code-scanning alerts                                        | 2 (25 on 18 December)     | 0 before the move                                                                              | same, `code-scanning/alerts`                                                             |
| String uses: old core / new core                                 | 614 / none yet            | gone at the swap / 0 outside named parsers                                                     | U8's counter                                                                             |
| Oak operations through the candidate model                       | 32                        | 1, then 32                                                                                     | P3, P5c                                                                                  |
| Oak schema forms; schema nodes, new core                         | 0 of 18; 0 of 1,294       | all                                                                                            | S30 `progress`                                                                           |
| Disagreements with ajv; types not identical                      | not measured              | 0; 0                                                                                           | F33, F34                                                                                 |
| Picture cells right                                              | 143 of 349                | at the swap at least 102, with none of the 71 Oak uses lost; all 143 after T1; then 405 of 405 | T0.5, `pnpm picture`                                                                     |
| Constructs reachable and unbuilt                                 | no check exists           | 0                                                                                              | T0.4                                                                                     |
| OCE's 14 capability rows proved                                  | 0                         | 14                                                                                             | R3.6, then O3.3                                                                          |
| OCE's other OpenAPI sources: dependencies / files importing them | 6 / 82                    | 0 / 0                                                                                          | O0.2                                                                                     |

### What needs the owner, and when

None of these blocks the start.

1. **Specification version 0.12.0** (end of step 2): typed words naming the version. It lists by name each string kept
   as text, each file allowed to read characters (SPEC-AR-3 lets a grammar's own parser do so; no part of the model or
   a writer is among them), and each check retired at the swap. A second version follows in step 5.
2. **What SPEC-G-2 covers**, asked separately within it. Your words are "our spec cannot be met until main is green".
   378 SonarCloud issues are open, at least 119 of them in Practice tooling, which your words of 20
   November on the practice documents ("Leave it alone, use the OCE Practice") are read as covering.
   Recommended: the clause covers what travels to OCE. If you say no, the rest are cured before the move.
3. **Recording live v1 responses with an Oak API key** (R1.6; needed by step 6). Recommended: yes, read-only,
   recordings kept out of git. Without it, old and new validators are compared on generated samples only. A live
   response that breaks one of Oak's own constants comes to you.
4. **Practice and doctrine texts** changed in X4.5, shown before they merge.
5. **One step by hand after U2**; detail held by the Coordinator.
6. **Lane Z's version of the specification**, with its two questions: which side an OpenAPI schema states when Zod
   strips keys or fills a default, and the three parts of the input. Both are at the end of lane Z, with advice.
7. **Ratifying OCE's two Castr plans** after M2.3, and **archiving Castr's repository** after M3.

You are also asked if the attacks at P-10 change the model's structure a second time, if a lost picture cell cannot be
rebuilt, or if X1 finds a behaviour nothing in the new core proves.

### Critical files

- Castr: `docs/SPECIFICATION.md`, `pnpm-workspace.yaml`, `.github/workflows/ci.yml`, `lib/src/index.ts`,
  `lib/tests-picture/cases/castr-convert.ts` and `right-today.ts`, and the new workspace `core/`.
- The model: `lib/tests-picture/design/model.ts` and `boundary.ts` on `origin/design/model-prototype`.
- OCE: `packages/sdks/oak-sdk-codegen/code-generation/` and `packages/core/oak-eslint/src/rules/boundary.ts`.

**Reused, not rebuilt:** the picture and its corpus; the prototype's types and, from lane P, its slice files and tests,
which S and F port; one existing
`agent-tools` helper for lane U (detail held by the Coordinator); the string-counting script and the spike, both held by the Coordinator,
supplied in the unit's brief; OCE's `Result` type.

### Verification, end to end

1. `pnpm check:ci` passes in Castr on the assembled branch (X5.1), with the string count at 0.
2. `pnpm picture` shows Oak's v1 right in every column, and later every row right.
3. ajv, an independent walk of the document and the compiler agree with Castr's output on all of Oak's v1, and a
   deliberately broken writer is caught each time, a dropped optional key included.
4. OCE's generate, build, type-check, lint and tests pass in a local rehearsal against the Castr build (R3), then in OCE (O3.3),
   and the serialised MCP `tools/list` differs only where a difference is named.

### What every sub-plan holds

ID and outcome; conceptual boundary; depends on; files owned; files not to touch; starting failing test;
steps; done when (exact command and result); metric (today, target, instrument); step-back points;
estimate under 20 minutes; reviewer; parallel with.

- **The estimate is the sub-plan's total time, under 20 minutes:** reading, writing, targeted tests passing and the diff
  handed over. The owner, 19 December 2026: "all sub-plans are sub 20 mins total time". The shared commit, push (four to
  ten minutes), CI, review and owner approval are stated apart. An estimate is a guess until the first two units are
  timed; then the rest are resized.
- **Step back, not optional:** at the start (who uses this, is it on the critical path), at the midpoint,
  and before handing over; also at 20 minutes, at a second failed check, or when a file outside the
  owned list is needed. One message, one of cut, cheaper, stop, carry on. Each lane steps back between
  waves before the next starts.
- **Review:** one fitting OCE reviewer per unit; fuller review for the model, first slice, swap and cutover. The
  `openapi-`, `zod-` and `json-schema-expert` named in some rows exist only in Castr: there they give a second reading
  beside OCE's `type-expert`, or `mcp-expert` where the output is served.
- **Every brief** carries the project's standing lines for briefs, and the skill map.

## Part B. Knowledge safety sweep

### Where the full reports are

The six survey reports, two strategy reviews, four sub-plan reports and six plan reviews are in the planning session's
record, held by the Coordinator. Where a finding below names a section of a report, it is there.

| Job                                                                      | State at the sweep                                                                |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| String-manipulation census                                               | Done                                                                              |
| Model prototype assessment                                               | Done                                                                              |
| Present code, tests, gates                                               | Done                                                                              |
| Owner rulings, owed work, process cost                                   | Done                                                                              |
| OCE's OpenAPI and codegen consumption                                    | Done                                                                              |
| Oak v1 census, AST emission, end-to-end spike                            | Done; the spike's source is held by the Coordinator, supplied in the unit's brief |
| Strategy reviews: architecture-expert-fred, assumptions-expert           | Done; findings folded into Part A                                                 |
| Plan reviews: architecture (betty), test, type, mcp, config, assumptions | Done; findings folded into Parts A and C                                          |
| Sub-plans: U+P+A, S+F, X+T, R+M+O                                        | Done; spliced into Part C, with each report's open doubts left in its record      |

All findings below are the agents' reports. This session has not checked them independently, and
no test suite or gate was run. Check what a decision rests on before relying on it.

### Findings to keep

**Strings** (type-checked count at `66cf532d`)

- 614 uses in 95 of 285 files; 64 are diagnostics or edge serialisation, leaving 550 in 74 files.
- By kind: lodash string functions 70, character access 47, `join` 44, templates 186, `+` 44,
  `CodeBlockWriter` 172, ts-morph text properties 27, `getText` 5, `JSON.stringify` 19, regex 0.
- The counting script is held by the Coordinator, supplied in the unit's brief; U6 ports it. It covers `lib/src` without tests, `test-helpers`, `characterisation/`, `fixtures/`, `scalar-guard`.
- Blind spots: literal code with no substitution, recognition by method name, text in model fields.
- Independent of the model, can start now: Zod writer units except `zodChain` (`index.ts:268`,
  `generators/primitives.ts:186`), all TypeScript type-writer units, endpoint units, and parsers for
  JSON Pointer/reference, path template, media type, status and method.
- Likely dead code: `ast/builder.ts`, `generate-jsdoc-array.ts`, `enum-helpers` Zod functions.
- Three suspected defects in code the swap deletes; detail held by the Coordinator.

**Model prototype** (`origin/design/model-prototype` at `20629a5b`, 5,895 lines, none of 6 proofs met)

- The shape half is sound. Four faults its own records do not list:
  1. Schemas and API boundaries do not join; no type represents a document with named schemas.
  2. OpenAPI's schema vocabularies are missing from the coverage map. Oak uses `example` in 122
     schemas and the model has no slot for it.
  3. `closures.ts` is wrong for `{type: object, oneOf: [closed objects]}`, 16 of Oak's 17 objects
     that state no key policy.
  4. The "one meaning, one value" type proof compares values with themselves.
- Oak's document needs none of the 81 owed kinds.
- A wave breakdown with files and tests per unit is in section 4 of that report. First splits the
  shared files, joins the halves and adds the vocabularies; then about 13 parallel groups.

**Present code and gates**

- No product module earns a clean keep. Worth keeping: the picture, fixtures, corpora, gates.
- Delete under section 11: MCP and Markdown writers, `shared/doctor`, `conversion/*`.
- Scalar's `upgrade` rewrites document versions (`upgrade-validate.ts:59,68`), which section 6 forbids.
- Missing for SPEC-C-1: the `paths`/`operations`/`components`/`webhooks`/`$defs` type module, 21 of
  Oak's 24 rows not right, of 74; a run report; the rest of Appendix B's tables.
- CI 6m27s; pre-push four to ten minutes. This machine has Node 26.14; the repository wants 24.x.
- A new workspace needs its own scripts and coverage thresholds; turbo skips a missing script silently.
- Alerts: vite 8.3.5 to 8.3.7 (critical), cross-spawn 7.0.6 to 7.1.1, ws 8.21.0 to 8.23.0,
  minimatch 11.0.3 to 11.0.8, glob 14.0.3 to 14.0.6. `pnpm audit` reports 11 advisories in all; semver and postcss also
  needed floors. Pull request 213 carries the cure.

**OCE as consumer** (read at `92c558e84`; nothing run)

- To replace: `openapi-zod-client` with its adapter (532 lines), `openapi-typescript`, `openapi3-ts`,
  and `zodgen-core.ts` (327 lines). 34 replace calls rewrite third-party output today.
- To support: `openapi-fetch`, `@modelcontextprotocol/sdk`, Zod 4.
- v1 changes all 32 shared operation IDs and drops all 30 named `*ResponseSchema` components, which
  breaks OCE's consumers and its name-based `oakUrl` decoration whichever generator is used.
- Consumers look inside Zod instances (`.element.options`, `.shape...unwrap()`), so Castr's static
  types must keep object, array and enum nesting and `.unwrap()` on optional keys; enums need `z.enum`.
- Numeric-string coercion must stay in OCE: SPEC-P-2 excludes author functions.
- OCE's Castr texts are stale: `docs/architecture/oce-integrity-and-castr.md`, the two sketch plans
  `oce-castr-integration-profile` and `oce-castr-generator-replacement`, ADR-108, ADR-055.
- Arrival gap of the old code under OCE's lint: 769 findings in 235 of 436 files (2 November probe).
- **Section 8 of that report is a 14-row capability list, each with a test observable in OCE.** Use
  it as the acceptance table for the integration sub-plans.

**AST feasibility** (throwaway JavaScript, response schemas only, in memory)

- All of Oak's v1 response schemas were read and emitted as Zod and TypeScript through `ts.factory`; it compiled
  and agreed with ajv on 13,686 samples (3,433 accepted, 10,253 refused). 134 dense lines. Types
  were mutually assignable in 248 checks.
- Each proof alone misses faults: sampling missed wrong types, type checks missed open objects and a
  lost `z.url()`. **Both missed `z.xor` written as `z.union`**, so `oneOf` needs its own fixture with
  overlapping branches. `maximum` occurs only on parameters.
- Every unit needs a break-the-writer control. Type-check with and without `exactOptionalPropertyTypes`.
- Holes a lint rule must cover: `createIdentifier` and `createNumericLiteral` print any text unchecked.
- Writer choices: `.exactOptional()` for optional keys; `z.xor` for `oneOf`; computed key for
  `__proto__` in values; prefix-minus node for negatives; no JSDoc in C-1 (`*/` is not escaped).
- Closing an object beside `oneOf` needs `unevaluatedProperties: false`, not `additionalProperties`.
- `yaml` 2.9.1 can parse both JSON and YAML with ranges, number source text and duplicate keys.
  Report a JSON Pointer too: Oak's file is effectively one line.
- SPEC-N-3 advice: read Zod's runtime definition, with the checker as companion for `.default`,
  `.brand` and positions. SPEC-AR-6 names one thing a runtime read cannot tell; there are at least two.
- Before the writers, settle: names that are not identifiers (`error.BAD_REQUEST`), and located
  rejection of bounds a double cannot hold. TypeScript stays on 6; version 7 moved these APIs.

**Process**

- Since 21 September: 553 commits, 29 touching product code, 403 touching `.agent` (a second count makes the product figure 32).
- What found defects was running things and outside readers, not prose or coverage maps.
- Owner rulings that bind most: 24 November, "The IR and the writers must not use string
  manipulation. Where that constraint is impossible to fulfil flag it to me and we will discuss it";
  18 November, Castr does not move until working and correct are defined and tested in isolation.
- Specification changes need the owner's typed words naming the exact version.
- Old plans to supersede: `after-0.8.0-next-steps.md`, `castr-course.md` (keep its owner quotations
  and "what travels"), `model-design.md`, `proof-programme-loop-review.md`. Keep
  `example-input-library.md`, re-pointed. The full list is in section 5 of the rulings report.

### This session's own slips

- The first six briefs lacked the project's standing lines for briefs.
- Two large files were read only in part: the specification from line 614 and
  `after-0.8.0-next-steps.md` from line 783. The rulings agent covered them.

### Not conserved, with reasons

- A working export of the prototype branch; git has it.
- Branch, worktree and alert state: read it fresh from git and GitHub.
- Standing fences: in the instructions every session loads at its start.

## Part C. The sub-plans

### C1. Lanes U, P and A: unblock, prototype, amendment

#### Assumptions

1. "Under 20 minutes" means a sub-plan's total time until targeted tests pass and the diff is handed over, as Part A states. The shared commit, push, CI and review are extra.
2. Estimates are guesses for an agent author. The only basis is the spike, which wrote 10,342 tokens between two clock readings 93 seconds apart. Resize after the first two units.
3. The owner's brief of 18 December asks for parallel work. I read that as parallel authoring, with the ruling "one gate at a time" (21 September) still binding whole-repository gates.
4. Lane P works on `design/model-prototype`, which has no pull request by design. CI therefore never runs there, and the local pre-push `check:ci` is its only full gate.
5. The next specification version is called 0.12.0 here. The owner may name another.
6. Reviewers are OCE's agents, in `.claude/agents/` of the OCE checkout; Castr's own specialists give a second reading.
7. Until lane A settles SPEC-N-2, no sub-plan names the new core's directory.

#### Conventions for every unit

| Short form | Meaning                                                                                                                             |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `D/`       | `lib/tests-picture/design/`                                                                                                         |
| `PT x`     | `pnpm --filter @engraph/castr exec vitest run --config vitest.picture.config.ts tests-picture/x`                                    |
| `AT x`     | `pnpm --filter @engraph/agent-tools exec vitest run --passWithNoTests=false x`, because that workspace passes when no test is found |
| `TC`       | `pnpm --filter @engraph/castr type-check`                                                                                           |
| `LINT x`   | `pnpm --filter @engraph/castr exec eslint x`                                                                                        |

These fields are the same for every unit, so the tables leave them out:

- **Done when** also needs `TC` and `LINT` on the owned files to exit 0. For agent-tools, use `pnpm --filter @engraph/agent-tools type-check` and `lint`.
- **Files not to touch:** everything not listed under "Owns". Always excluded unless owned: `docs/SPECIFICATION.md`, `pnpm-lock.yaml`, `lib/package.json`, all of `lib/src`.
- **Steps:** write the failing test and see it fail for the stated reason; write the code; run the done-when commands; where a "Break" is given, apply it, see the failure, undo it. "Notes" holds anything extra.
- **Step back (not optional):**
  - At the start, the midpoint and before hand-over.
  - Also at 20 minutes, at a second failed check, or when an unowned file is needed.
  - One message, one of: cut, cheaper, stop, carry on.
- **Parallel with:** every other unit in the same wave, unless the table says otherwise.
- **Set-up:** one worktree per author; where the shell is not on the repository's Node 24, `nvm use` does not last between an agent's commands, so each command is prefixed with it (`nvm use 24.22.2`, installed); then `pnpm install --frozen-lockfile`.
- **One lock for commits and pushes:** the pre-commit and pre-push hooks both run whole-repository gates, so an author holds the same lock around each commit as around each push, and makes few commits.
- **Never:** disable a check, add a suppression, or dismiss an alert. SPEC-G-3 counts each as red.

---

#### Lane U: Unblock

**Landing order is fixed.** Under SPEC-G-1 an open dependency alert holds merges, so only alert cures merge until U1 lands. Code-scanning alerts do not hold merges: U2 to U5 and U14 are off the critical path and are done any time before lane M, after the owner's answer on SPEC-G-2.

| Pull request         | Units     |
| -------------------- | --------- |
| 1 Dependency cure    | U1        |
| 2 Code-scanning cure | U2 to U5  |
| 3 Instruments        | U6 to U11 |
| 4 Records            | U12, U13  |

##### The 25 code-scanning alerts

Read with `gh api` on 18 December; all are from SonarCloud. Detail: GitHub code scanning.

| Unit                                         | Count |
| -------------------------------------------- | ----- |
| U2                                           | 12    |
| U3                                           | 6     |
| U4                                           | 3     |
| U5                                           | 2     |
| **Left to the swap**, which deletes the code | 2     |

Lane U therefore ends at **2 open, not 0**.

##### Wave U-1 (all in parallel)

| ID and outcome                               | Boundary                                        | Depends | Owns                                                                     | Failing test first                                       | Done when                                                                                                | Metric: today, target                      | Est.   | Reviewer        |
| -------------------------------------------- | ----------------------------------------------- | ------- | ------------------------------------------------------------------------ | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ------ | --------------- |
| **U1** No dependency alert open              | Version floors only                             | None    | `pnpm-workspace.yaml`, `pnpm-lock.yaml`                                  | `pnpm audit` reports 11 advisories                       | `pnpm audit` clean; `pnpm install --frozen-lockfile` exits 0; after merge the Dependabot query returns 0 | Open alerts: 7, 0                          | 8 min  | config-expert   |
| **U2** Its 12 code-scanning alerts are cured | Detail: GitHub code scanning                    | None    | Detail: GitHub code scanning                                             | Held by the Coordinator, supplied in the unit's brief    | Its targeted tests and lint pass; after merge its alerts read closed                                     | Its open alerts: 12, 0 after merge         | 5 min  | security-expert |
| **U3** Its 6 code-scanning alerts are cured  | Detail: GitHub code scanning                    | None    | Detail: GitHub code scanning                                             | Held by the Coordinator, supplied in the unit's brief    | Its targeted tests and lint pass; after merge its alerts read closed                                     | Its open alerts: 6, 0 after merge          | 10 min | security-expert |
| **U4** Its 3 code-scanning alerts are cured  | Detail: GitHub code scanning                    | None    | Detail: GitHub code scanning                                             | Held by the Coordinator, supplied in the unit's brief    | Its targeted tests and lint pass; after merge its alerts read closed                                     | Its open alerts: 3, 0 after merge          | 12 min | security-expert |
| **U5** Its 2 code-scanning alerts are cured  | Detail: GitHub code scanning                    | None    | Detail: GitHub code scanning                                             | Held by the Coordinator, supplied in the unit's brief    | Its targeted tests and lint pass; after merge its alerts read closed                                     | Its open alerts: 2, 0 after merge          | 12 min | security-expert |
| **U6** A function that counts string use     | The ten kinds S I J R T C W M G Y, plus D apart | None    | New `lib/tests-picture/strings/string-use.ts`, `string-use.unit.test.ts` | One fixture per kind counts 1; a near miss counts 0      | `PT strings/string-use.unit.test.ts` passes                                                              | Kinds counted: 0, 10                       | 12 min | test-expert     |
| **U7** One file of the picture touches `src` | The `UnknownRecord` type import                 | None    | The ten files listed below                                               | `grep -rl "src/shared" lib/tests-picture` gives 10 files | The same command gives none; `PT cases` passes                                                           | Files importing the type from `src`: 10, 0 | 6 min  | type-expert     |

**U1**

- Raise the floors: `vite ^8.3.7`, `minimatch ^11.0.8`, `glob ^14.0.6`. Add `ws ^8.23.0`, `cross-spawn ^7.1.1` and `semver ^7.8.6`, and raise `postcss ^8.5.35`, which the newer `vite` declares.
- Do not name a newest release by hand. `minimumReleaseAgeStrict` refuses anything under 24 hours old, and several current releases are that new.
- `patches/eslint-plugin-import-x@4.17.1.patch` exists because of minimatch 11, so lint is the proof that matters. Update the comment block with each advisory number.

**U2 to U5:** Detail: GitHub code scanning. The notes are held by the Coordinator, supplied in the unit's brief.

**U6:** The original script **does survive**, held by the Coordinator, supplied in the unit's brief. Port it to typed TypeScript. Its diagnostic test is a name pattern; keep it identical, or the 614 baseline means nothing.

**U7**

- Import the type from `type-fest`, already a development dependency. A hand-written type meets two lint rules that contradict each other.
- The ten files are `rows/json.ts` and, under `cases/`: `castr-convert`, `projection`, `reference`, `run-case`, `run-structure-case`, `schema-case`, `schema-structure-cases`, `structure-case`, `structure-cases`.

**Step back after U-1:** Is pull request 1 merged with zero dependency alerts?

- Yes: wave U-2 and every other lane may land.
- No: nothing else lands. All effort goes to the alert that remains.

##### Wave U-2 (after U-1)

| ID and outcome                               | Boundary                       | Depends | Owns                                                                                                                                                                                               | Failing test first                                             | Done when                                                                                         | Metric: today, target                                           | Est.   | Reviewer                   |
| -------------------------------------------- | ------------------------------ | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ------ | -------------------------- |
| **U8** The count is a command                | Repository use of U6           | U6      | `lib/package.json` (one script), new `lib/tests-picture/strings/print-string-use.ts`                                                                                                               | U6's fixtures, through the command                             | `pnpm --filter @engraph/castr strings src` prints 614, as S70 I47 J44 R0 T186 C44 W172 M27 G5 Y19 | Old core: 614, recorded once. New core: 0 outside named parsers | 8 min  | test-expert                |
| **U9** The generator is a parameter          | How the picture obtains output | U7      | `lib/tests-picture/cases/castr-convert.ts`, `run-schema-cases.ts`, `declared-limits.gen.test.ts`; new `generator.ts`, `today-generator.ts`, `generator.unit.test.ts`; `documents/run-documents.ts` | A stub generator that emits nothing makes every cell "missing" | `PT cases/generator.unit.test.ts` and `PT documents` pass                                         | Generators the picture can run: 1, any                          | 15 min | architecture-expert-barney |
| **U10** Old and new cannot import each other | The import rule                | U7      | `lib/.dependency-cruiser.cjs`, new `lib/tests-picture/import-pairs.e2e.test.ts`                                                                                                                    | A planted forbidden import is not reported                     | `PT import-pairs.e2e.test.ts` and `pnpm depcruise` pass                                           | Pairs guarded: 0, 1 live                                        | 12 min | architecture-expert-fred   |

**U8:** The 614 is a calibration of the counter, read once. No standing test pins the old core's count: it would break the swap. On `core/src` the counter has no diagnostic exclusion.

**U9:** `today-generator.ts` becomes the only file importing `../../src/index.js`. `run-documents.ts` and `readDocument` also use `@scalar/openapi-parser`; this unit replaces both with `yaml`.

**U10**

- `lib`'s script cruises `src` only, so the rule would never fire: it becomes `depcruise src tests-picture`, applied by the integrator because U8 owns that file in this wave.
- Write a helper that takes two paths and returns both rules. Use it now for `src` against `tests-picture`, with `today-generator.ts` as the one exception.
- The new core's path waits for SPEC-N-2; S05b then adds one line.
- A new workspace reaches Castr by package name, so lane S must run the rule from the repository root.
- Do not use `eslint-plugin-boundaries`. The census report cites the config's own comment that it resolves no internal imports.

##### Wave U-3 (after U-2)

| ID and outcome                                       | Boundary                                                      | Depends           | Owns                                                                                                                           | Failing test first                                             | Done when                                                                                                                                      | Metric: today, target                                           | Est.   | Reviewer        |
| ---------------------------------------------------- | ------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ------ | --------------- |
| **U11** Each generator has its own right-today lists | Expected results as data                                      | U9                | `lib/tests-picture/cases/right-today.ts`, the four `*-cases.gen.test.ts` files that read it, `documents/documents.gen.test.ts` | A second generator named in the lists has no expectations      | `pnpm --filter @engraph/castr test:picture` passes with today's verdicts unchanged                                                             | Expectations written inside tests: all but "right"; target none | 15 min | test-expert     |
| **U12** The continuity record is true                | Current state only                                            | U1 merged         | `.agent/memory/operational/repo-continuity.md`                                                                                 | It says "`main` has no open dependency alerts"; GitHub shows 7 | `pnpm repo-validators:check` and `pnpm markdownlint-check:root` pass                                                                           | False current-state lines known: 2, 0                           | 8 min  | docs-adr-expert |
| **U13** One plan is in force                         | Plan files and live pointers                                  | The approved plan | The plan's new file in `.agent/plans/active/`; the four old plans; live pointers below                                         | `active/` holds five plans                                     | As U12; `grep` for the four names in live pointers finds only archive paths                                                                    | Plans in `active/`: 5, 2                                        | 15 min | docs-adr-expert |
| **U14** Every other SonarCloud issue has an owner    | 353 issues beyond the 25 alerts. Detail: GitHub code scanning | U1 merged         | Held by the Coordinator, supplied in the unit's brief                                                                          | 353 issues have no owner                                       | Each is marked: dies at the swap, Practice tooling, or remains; the remainder is cut into cure units under 20 minutes each, done before lane M | Issues with no owner: 353, 0                                    | 12 min | code-expert     |

**U11:** The "wrong", "refused", "crashed" and "not judged" expectations sit inside the test files today, not in `right-today.ts`. They must move too, or the new core cannot have its own.

**U12:** Say that the alerts were found on 18 December and cured by U1. Point "Next safe steps" at the new plan.

**U13**

- Move these to `.agent/plans/archive/` with `status: superseded`: `after-0.8.0-next-steps.md`, `castr-course.md`, `model-design.md`, `proof-programme-loop-review.md`.
- Carry the owner's quotations and the "MOVE: what travels" section (`castr-course.md:268`) into the new plan first.
- Re-point only live files: `roadmap.md`, `session-continuation.prompt.md`, `delivery-ledger.md`, `practice-index.md`, root `README.md`, `active/README.md`, `example-input-library.md`, and the thread record's first section.
- Leave dated reports and research as they are. No gate checks Markdown links.

**U11 also splits the lists one file per construct family and generator** (`cases/right/{today,new}/<family>.ts`), so lane T's families never share a file and today's expectations stay apart from the new core's; the joined lists must still hold 41, 20, 50, 3 and 29. If that takes it past 20 minutes, the split is its own unit.

**Step back after U-3:** Can lane S judge a new core with no further change to the picture, the counter or the import rule?

- Yes: the lane closes.
- No: add the missing instrument to lane S's first wave, named.

---

#### Lane P: Prototype

All work is in `D/` on `design/model-prototype`. Nothing in it may import `lib/src`. One integrator pushes **once per wave**. In wave P-1 the integrator merges author branches; from wave P-2 on, authors hand over staged diffs and the integrator commits once per wave.

New code goes under `D/slice/`:

| Path                         | Holds                                                                            |
| ---------------------------- | -------------------------------------------------------------------------------- |
| `tree.ts`                    | Syntax-tree helpers and the one print call                                       |
| `read/`                      | `source`, `pointer`, `schema`, `scalar`, `object`, `array`, `choice`, `boundary` |
| `write/zod/`, `write/types/` | The same four families, plus `module`                                            |
| `proof/`                     | Sampling, type checks, boundary check                                            |

The spike's source is held by the Coordinator, supplied in the unit's brief. Use it as a guide. It is untyped, hides its model, and covers response schemas only.

##### Wave P-0 (serial)

| ID and outcome                                            | Depends | Owns                                           | Failing test first       | Done when                            | Metric: today, target                              | Est.  | Reviewer    |
| --------------------------------------------------------- | ------- | ---------------------------------------------- | ------------------------ | ------------------------------------ | -------------------------------------------------- | ----- | ----------- |
| **P0** The branch is current and its baseline is measured | None    | Merge of `origin/main`, no hand edits expected | None: this unit measures | `PT design` passes; record the count | Behind `main`: 17 commits, 0. Tests: 122 by record | 8 min | code-expert |

##### Wave P-1 (parallel)

| ID and outcome                          | Boundary                                         | Owns                                                              | Failing test first, and Break                                                                                                                | Done when                                    | Metric: today, target                                              | Est.   | Reviewer                 |
| --------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------ | ------ | ------------------------ |
| **P1a** Trees print correctly           | Syntax-tree helpers                              | `D/slice/tree.ts`, test                                           | Quotes, newline, U+2028, `__proto__` and negative numbers survive a round trip. Break: pass raw text as an identifier; the helper refuses it | `PT design/slice/tree.unit.test.ts`          | Cases: 0, 8                                                        | 8 min  | code-expert              |
| **P1b** A rejection says where          | Source text, position, JSON Pointer              | `D/slice/read/source.ts`, `pointer.ts`, tests                     | A bad value gives line, column and pointer; `~0` and `~1` decode; a bad escape is refused                                                    | `PT design/slice/read`                       | Rejections located: 0, all                                         | 10 min | type-expert              |
| **P1c** One type holds a whole document | The joined root                                  | New `D/root.ts`, test                                             | A document with one named schema has a dangling edge; an edge of the wrong target kind does not compile                                      | `PT design/root.unit.test.ts`                | Types joining the halves: 0, 1                                     | 10 min | architecture-expert-fred |
| **P1d** `example` has a place           | Annotations                                      | `D/model.ts` (`Said` only), `coverage.ts`, `coverage.e2e.test.ts` | A value with `examples` does not compile                                                                                                     | `PT design`                                  | Owed kinds: 81, 79. Oak schemas with `example` held: 0 of 122, all | 8 min  | type-expert              |
| **P1e** A judge outside Castr           | Samples and closing                              | `D/slice/proof/samples.ts`, test                                  | `type: object` with `oneOf` of closed objects must accept a valid value. Break: close it with `additionalProperties`; ajv refuses the value  | `PT design/slice/proof/samples.unit.test.ts` | Closing forms proved: 0, 2                                         | 12 min | test-expert              |
| **P1f** Numbers are exact               | Decimal text to an exact number, and to a double | `D/exact.ts`, test                                                | `0.2413793` is read exactly; `12345678901234567890` is refused as a double                                                                   | `PT design/exact.unit.test.ts`               | Number text read exactly: no, yes                                  | 10 min | code-expert              |

Depends: P0 for all.

- **Consumer faults early:** once P3 passes, run R1.3's `openapi-fetch` check and R1.4's introspection check here, in `D/slice/consumer/`. They move to `core/proof/consumer/` with F38.
- **P1b** reads with `js-yaml`, the product's parser, so its offsets are tested before approval. `parseEvents` checks no duplicate keys and stops at depth 100: our code finds duplicates and sets the depth. The judge reads with `JSON.parse`.
- **P1c:** edges are typed by target kind, with one definition map for each kind. A path template keeps its own text beside its parts, because Appendix B.4 keys `paths` by it and joining the parts would be string building.
- **P1d:** hold one list. OpenAPI says the single `example` is deprecated in favour of `examples`, so one `example` is a list of one. `stated-by` counts may move; report the change. JT-100, gathering `examples`, stays owed and goes to P8h.
- **P1e** closes with `unevaluatedProperties: false`.

##### Wave P-2 (parallel, after P-1)

The operation is `getSubjectsGetSubjectKeyStages`: one path parameter with an enumeration, an array of closed objects, and three named error components.

| ID and outcome               | Boundary                     | Owns                                                                              | Failing test first                                                                   | Done when                                    | Metric: today, target  | Est.   | Reviewer                  |
| ---------------------------- | ---------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------- | ---------------------- | ------ | ------------------------- |
| **P2a** Its schemas are read | Schema to `Shape`            | `D/slice/read/schema.ts`, `scalar.ts`, `object.ts`, `array.ts`, `choice.ts`, test | The 200 schema gives the expected shape; an unread keyword is refused with its place | `PT design/slice/read/schema.unit.test.ts`   | Forms read: 0, 5 of 18 | 15 min | type-expert               |
| **P2b** Its boundary is read | Operation to parts and edges | `D/slice/read/boundary.ts`, test                                                  | Address, method, identity, parameter and four statuses; a stub reads schemas         | `PT design/slice/read/boundary.unit.test.ts` | Operations read: 0, 1  | 12 min | architecture-expert-betty |
| **P2c** Zod is written       | Shape to Zod tree            | `D/slice/write/zod/*`, test                                                       | A hand-written shape prints a module that loads and decides                          | `PT design/slice/write/zod`                  | Forms written: 0, 5    | 15 min | type-expert               |
| **P2d** Types are written    | Shape to type tree           | `D/slice/write/types/*`, test                                                     | The same shape gives a type the compiler accepts and refuses correctly               | `PT design/slice/write/types`                | Forms written: 0, 5    | 12 min | type-expert               |

P2a, P2c and P2d create all four family files. An unbuilt family returns a located `NOT-YET-BUILT`, so wave P-4 never edits the dispatcher. Component names such as `error.BAD_REQUEST` are not identifiers: use generated constants and a registry keyed by the source name.

##### Wave P-3 (serial)

| ID and outcome                                    | Depends  | Owns                                | Failing test first, and Break                                                                                                               | Done when                                                                                  | Metric: today, target                     | Est.   | Reviewer                    |
| ------------------------------------------------- | -------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------- | ------ | --------------------------- |
| **P3** One operation, document to compiled output | P-1, P-2 | `D/slice/one-operation.e2e.test.ts` | The test names the operation and asks for agreement on 4 responses and 1 parameter. Break: open an object; turn a string type into a number | `PT design/slice/one-operation.e2e.test.ts` passes, with samples and disagreements printed | Operations proved: 0, 1. Disagreements: 0 | 12 min | type-expert and test-expert |

**Step back after P-3:** Did the model hold everything this operation says, without a field added to suit a writer?

- Yes: widen.
- Something was missing but fits: add it as a named unit in P-4.
- A node kind must change: stop. That spends the one whole reworking left by `model-design.md`'s limit, and the coordinator is told first.

##### Wave P-4 (parallel, after P-3)

Each family unit owns its three files: `read/x.ts`, `write/zod/x.ts`, `write/types/x.ts`.

| ID and outcome                          | Family and forms                                                               | Failing test first, and Break                                                                              | Done when                                         | Metric: today, target  | Est.   | Reviewer                  |
| --------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ---------------------- | ------ | ------------------------- |
| **P4a** Scalars                         | Plain number, `maximum`, boolean, null, `["string","null"]`, `const`, `uri`    | `maximum` refuses one above. Break: `z.url()` to `z.string()`                                              | `PT design/slice/scalar.e2e.test.ts`              | Forms proved: 0, 7     | 12 min | type-expert               |
| **P4b** Objects                         | Optional keys, no stated policy, schema-valued extra keys with `propertyNames` | An optional key given `undefined`. Break: `exactOptional` to `optional`                                    | `PT design/slice/object.e2e.test.ts`              | Forms: 0, 3            | 12 min | type-expert               |
| **P4c** Choices                         | `anyOf`; `oneOf` beside `type: object`                                         | A fixture with **overlapping** branches. Break: `z.xor` to `z.union`; Oak's own document cannot catch this | `PT design/slice/choice.e2e.test.ts`              | Forms: 0, 2            | 15 min | test-expert               |
| **P4d** Arrays                          | `minItems`                                                                     | Break: drop the bound                                                                                      | `PT design/slice/array.e2e.test.ts`               | Forms: 0, 1            | 6 min  | code-expert               |
| **P4e** Every operation is read         | Owns `read/boundary.ts` and its test                                           | 32 operations, one POST body, one 302, one response header                                                 | `PT design/slice/read/boundary.unit.test.ts`      | Operations: 1, 32      | 15 min | architecture-expert-betty |
| **P4f** The five exported types         | Owns `write/types/module.ts`, test                                             | `paths`, `operations`, `components`, `webhooks`, `$defs` against Appendix B.4's rows                       | `PT design/slice/write/types/module.unit.test.ts` | Exports: 0, 5          | 15 min | type-expert               |
| **P4g** Every Zod schema has an address | Owns `write/zod/module.ts`, test                                               | Reach a schema by component, response, parameter and body                                                  | `PT design/slice/write/zod/module.unit.test.ts`   | Kinds of address: 2, 4 | 10 min | architecture-expert-fred  |

##### Wave P-5 (closed 19 December 2026)

What it showed, at commit `d4d5e723` of `design/model-prototype`, on Oak's whole v1 document:

- **Decisions (P5a):** the Zod and the JSON Schema each decide 77,729 generated samples of 206 schemas (124 responses, 77
  parameters, 1 header, 1 body, 3 components) as ajv does: 29,120 accepted and 48,609 refused. Every accepted value comes
  back equal. `z.url()` and ajv's `uri` are known to differ on listed malformed addresses, at 5 places in Oak's document.
- **Attack:** a separate attacker ran about 26,500 random documents and 578,000 values, and found no disagreement.
- **Types (P5b):** the Zod and the TypeScript types are identical at 206 addresses, in both compiler modes.
- **Boundaries (P5c):** 32 of 32 operations matched in three outputs: types, Zod and endpoints.
- **Return (P5g):** the document is written back as OpenAPI with three kinds of difference, all of notation: an empty
  `parameters` is written as none, `example` as a list in `examples`, and an `enum` of one value as `const`.
- **Return from Zod (P5h):** all 206 schemas return through Zod's own converter, and all 93 references return by name.

| ID and outcome                                | Boundary                                                  | Owns                                                           | Failing test first, and Break                                                                                                                                                                                                                | Done when                                        | Metric: today, target                                          | Est.   | Reviewer                  |
| --------------------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------- | ------ | ------------------------- |
| **P5a** All of Oak agrees with ajv            | Decisions on samples                                      | `D/slice/oak-samples.e2e.test.ts`                              | 124 responses, 77 parameters, 1 header, 1 body, 3 components. Break: remove the closing, the request body's included, because on Oak it changes decisions on only 1 of the 206 schemas                                                       | That test passes and prints counts               | Disagreements: 0. Forms: 18 of 18                              | 12 min | test-expert               |
| **P5b** Zod and types agree                   | Assignability both ways                                   | `D/slice/oak-types.e2e.test.ts`                                | Assignable both ways **and exactly the same type, with the same optional keys, and no `any`**, under `strict` and with `exactOptionalPropertyTypes`. Breaks: null to undefined; an optional key dropped; a property and the root typed `any` | That test passes in both modes                   | Diagnostics: 0                                                 | 12 min | type-expert               |
| **P5c** Boundaries match the source           | SPEC-C-1 part 1's independent check                       | `D/slice/proof/boundaries.ts`, test                            | Reads the JSON directly, not the reader. Break: swap two statuses                                                                                                                                                                            | `PT design/slice/proof/boundaries.e2e.test.ts`   | Boundaries matched: 0, 32                                      | 12 min | architecture-expert-wilma |
| **P5d** Closures are listed                   | Where Castr supplied a closure                            | `D/slice/proof/closure-list.ts`, test                          | Finds the 17 objects with no stated policy, 16 beside `oneOf`                                                                                                                                                                                | `PT design/slice/proof/closure-list.e2e.test.ts` | Listed: 0, 17                                                  | 8 min  | test-expert               |
| **P5e** JSON Schema is written                | Shape to JSON Schema 2020-12                              | `D/slice/write/json-schema.ts`, test                           | ajv on the output agrees with ajv on the source. Break: omit `unevaluatedProperties`                                                                                                                                                         | `PT design/slice/write/json-schema.e2e.test.ts`  | Forms written: 0, 18                                           | 12 min | type-expert               |
| **P5f** The model can be decorated            | Editing, OCE's `oakUrl`                                   | `D/slice/edit/add-property.ts`, test                           | Add `oakUrl` to one response in the model; the Zod, types and JSON Schema written from it all carry it. Break: an unknown operation is refused                                                                                               | `PT design/slice/edit`                           | Responses decorated through the model: 0, 1                    | 12 min | architecture-expert-betty |
| **P5g** Oak's document returns from the model | Root to OpenAPI 3.1, as a value and never text            | `D/slice/write/openapi.ts`, `D/slice/proof/returned.ts`, tests | The document written from the Root is compared with the raw document outside Castr; every difference is one the specification declares. Breaks: drop a description, a reference, a tag                                                       | `PT design/slice/write/openapi.e2e.test.ts`      | Undeclared differences: not measured, 0                        | 15 min | test-expert               |
| **P5h** Oak's schemas return from Zod         | Zod's own converter as a stand-in reader, with input mode | `D/slice/oak-zod-return.e2e.test.ts`                           | All of Oak's schemas, and the 93 responses that are references: names, references and descriptions are compared as well as decisions on samples. Breaks: `z.object` for `z.strictObject`; a lost name; a lost description                    | `PT design/slice/oak-zod-return.e2e.test.ts`     | Schemas returned: 0, 206. Referenced responses returned: 0, 93 | 15 min | test-expert               |

None of this claims SPEC-G-5's adequacy; samples come from our own generator. P5h proves that the Zod holds enough, not that Castr can read it.

**Step back after P-5, the lane's main one:** _Is the candidate model fit to put to the owner, on this evidence?_ Yes, with
named changes: the owed groups of wave P-8, P8n among them, and P9s, which takes string use out of the product files.
P5a to P5h are run again once they are in.

##### Wave P-6 (closed 19 December 2026)

| ID and outcome                                                                                   | Boundary                                                   | Owns                                                                                                      | Failing test first                                                        | Done when                                                                                                                                                                                         | Metric: today, target                                       | Est.   | Reviewer                   |
| ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------ | -------------------------- |
| **P6a** Types split by concept                                                                   | Type files only                                            | `D/model.ts`, `boundary.ts`, new `D/types/*`, `elements.ts`, `string-leaves.ts`, `type-level.e2e.test.ts` | Checks read only two named files; a type in a third is unseen             | `PT design`, same count                                                                                                                                                                           | Type files: 2, one per concept                              | 15 min | type-expert                |
| **P6b** Coverage split by **owed group**                                                         | The map                                                    | `D/coverage.ts`, `coverage.e2e.test.ts`, new `D/coverage-map/groups/*`                                    | The sum of group lists must equal the owed list                           | `PT design/coverage.e2e.test.ts`                                                                                                                                                                  | Files shared by later units: 2, 0                           | 15 min | architecture-expert-barney |
| **P6c** String reasons split by type file                                                        | Reasons for text                                           | `D/string-leaves.e2e.test.ts`, new `D/string-reasons/*`                                                   | Every leaf is listed exactly once                                         | `PT design/string-leaves.e2e.test.ts`                                                                                                                                                             | Strings needing approval: 43, all by name                   | 10 min | code-expert                |
| **P6d** MCP tool definitions fit                                                                 | Room in the model                                          | `D/slice/mcp-room.e2e.test.ts`                                                                            | Three tools: parameters that share a `$ref`; a body; an array-root output | Each schema compiles and decides rightly under ajv 2020, with one root `$defs`; the test lists the model's place for name, title, description, icons, annotations, `_meta` and extension keywords | Tools shown: 0, 3                                           | 15 min | mcp-expert                 |
| **P9s (a)** No string use outside a named parser or its exact reverse printer: names and numbers | Header names, path prefixes, decimal numbers, status codes | Those uses in the product files of `D/slice/` and `D/exact.ts`                                            | The counter lists each use                                                | `PT design` passes and the counter finds none of the four outside `grammar/`                                                                                                                      | Uses in product files outside `grammar/`, both parts: 44, 0 | 12 min | architecture-expert-fred   |
| **P9s (b)** The same: references and messages                                                    | References, YAML faults, refusal wording                   | The rest of those uses                                                                                    | The counter lists each use                                                | `PT design` passes and the counter finds none outside `grammar/`                                                                                                                                  | As above                                                    | 12 min | architecture-expert-fred   |

- **P6b** splits by owed group, not by format as the prototype report proposed. One group touches several formats, so a split by format keeps files shared.
- **P9s** comes before A2c, which lists by name what is left. The product files are `D/slice/read`, `D/slice/write` and `D/exact.ts`; the proofs and the evaluator are judges, not the compiler.
- **P6d** is closed (19 December 2026). Three tool definitions built from the model are accepted by the MCP SDK's own Tool schema, and decide as ajv does. Icons, annotations, `execution` and `_meta` have no place in the model: the caller supplies them, and A2b records that.

##### Wave P-7 (parallel, after P-6)

| ID and outcome                                         | Owns                                                                             | Failing test first                                   | Done when                           | Metric: today, target                      | Est.   | Reviewer                  |
| ------------------------------------------------------ | -------------------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------- | ------------------------------------------ | ------ | ------------------------- |
| **P7a** Builders use the joined root                   | `D/root.ts`, `build.ts`, `build-boundary.ts`, `fragments-as-values.unit.test.ts` | A fragment pointing at a missing schema passes today | `PT design`                         | Dangling edges of any kind: unseen, 0      | 15 min | architecture-expert-fred  |
| **P7c** Closures tell three answers                    | `D/closures.ts`, `closures.unit.test.ts`                                         | Oak's form: today's answer refuses a valid value     | `PT design/closures.unit.test.ts`   | Oak closures answered rightly: 1 of 17, 17 | 15 min | architecture-expert-wilma |
| **P7e** Patterns, key names and `contains` have places | `D/types/step.ts`, `references.unit.test.ts`                                     | A reference into each has no identity                | `PT design/references.unit.test.ts` | Places missing: 3, 0                       | 8 min  | type-expert               |

- **P7c:** the answers are "as it stands", "by rewriting" and "refused". The current test asserts the fault (`closures.unit.test.ts:62-67`) and must change.

##### Wave P-8: the owed groups (parallel, after P-7)

Each unit owns `D/coverage-map/groups/<name>.ts`, its test, and its own new `D/types/<name>.ts`.

- **Failing test:** the group's kinds are owed.
- **Done when:** `PT design/coverage-map/groups/<name>.unit.test.ts` passes with the group at 0 owed, each kind held by a named element or refused with a clause.

| ID      | Group                                                                   | Kinds owed, target 0 | Est.   | Reviewer                  |
| ------- | ----------------------------------------------------------------------- | -------------------- | ------ | ------------------------- |
| **P8a** | Extension places, `x-` inside a schema included; unnamed examples       | 18                   | 12 min | type-expert               |
| **P8b** | `$comment`; external documentation on a schema                          | 7                    | 12 min | code-expert               |
| **P8c** | Formats: a name with parameters, on any kind                            | 9                    | 15 min | type-expert               |
| **P8d** | Content keywords                                                        | 10                   | 10 min | type-expert               |
| **P8e** | Discriminator and a choice decided by one key                           | 9                    | 15 min | architecture-expert-betty |
| **P8f** | XML                                                                     | 11                   | 15 min | code-expert               |
| **P8g** | Zod-only kinds                                                          | 10                   | 15 min | type-expert               |
| **P8h** | Combining annotations, JT-100 among them; order of branches             | 8                    | 12 min | architecture-expert-wilma |
| **P8i** | Keywords nobody defines                                                 | 4                    | 8 min  | code-expert               |
| **P8j** | OpenAPI text rows 003, 014, 017, 034, 076, 082                          | 6                    | 15 min | type-expert               |
| **P8k** | OpenAPI text rows 098, 107, 108, 117, 121                               | 5                    | 12 min | type-expert               |
| **P8l** | Source places and supplied closures in the record (`D/types/record.ts`) | Places held: 0, all  | 12 min | type-expert               |
| **P8m** | Closures over self-reference by fixed point (`D/closures.ts`, its test) | Cycles cut: 1, 0     | 15 min | architecture-expert-wilma |
| **P8n** | Places and absences                                                     | 6                    | 15 min | architecture-expert-betty |

**P8n's cases** come from running the model on 116 real documents: a path item with `$ref` and parameters of its own;
one header name on two encodings; a 3.2 example with both values or none; `schema` and `itemSchema` of one media type
sharing a place; absent `paths` and `responses` read as empty.

**Order of building**, where not all run at once, first by the documents each unlocks: P8n, P8c, P8e, P8j, P8k, P8h, P8i,
P8a, P8d, P8g, P8b, P8f.

OpenAPI's schema vocabularies enter the map inside P8b, P8e and P8f.

P8e and P8f are needed for a document to return as well as for output.

The owed kinds total 103, counted on 19 December 2026. Zod's 57 formats are apart, in P9a. **P8z** then runs alone: the integrator joins the new types into `Shape`, `Said` and the root. Done when `PT design` passes. 10 min, type-expert.

**Failing test of P8z:** the metric's check, run today, does not give its target.

##### Wave P-9 (parallel, after P-8)

| ID and outcome                                                                                             | Owns                                               | Done when                                   | Metric: today, target                                         | Est.        | Reviewer                 |
| ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------- | ----------- | ------------------------ |
| **P9a** Zod's formats are placed                                                                           | `D/coverage-map/groups/zod-formats.ts`, test       | `PT design/coverage-map/groups/zod-formats` | Formats owed: 57, 0                                           | 15 min      | type-expert              |
| **P9b, P9c** The fragments SPEC-N-1 names are values: reference identity, and evaluation that is not local | One new file and test each, `D/fragments/<set>.ts` | `PT design/fragments/<set>.unit.test.ts`    | Fragments of those two kinds not yet values: counted first, 0 | 15 min each | code-expert              |
| **P9j** Every string has a class and a reason                                                              | `D/string-reasons/*`                               | `PT design/string-leaves.e2e.test.ts`       | Strings outside the owner's four classes: unknown, 0          | 10 min      | architecture-expert-fred |

- **Failing test of P9a to P9j:** the metric's check, run today, does not give its target.
- **P9b and P9c:** first list them from the headings of `model-design-cases-2026-11-25.md`, so no fragment is in both. P10a to P10c attack the rest.
- **Cut:** the four-unit JSON Schema reader in the prototype report. Cost of the cut: the 123 statements stay checked against hand-written values, so a reader's misreading of them is untested. That reader belongs to SPEC-C-2.

##### Wave P-10 (close)

| ID and outcome                                                               | Owns                   | Done when                                                      | Metric: today, target    | Est.        | Reviewer             |
| ---------------------------------------------------------------------------- | ---------------------- | -------------------------------------------------------------- | ------------------------ | ----------- | -------------------- |
| **P10a to P10c** One attack per format: OpenAPI, JSON Schema, Zod (parallel) | Nothing: findings only | Each returns cases the model cannot hold, each with a document | Unheld cases: unknown, 0 | 15 min each | These are the review |

**End-of-wave step backs**

| After    | Question                                                        | What the answer changes                                       |
| -------- | --------------------------------------------------------------- | ------------------------------------------------------------- |
| P-0      | Does the suite pass on the merged branch?                       | No: cure that first                                           |
| P-1, P-2 | Does each part work on its own fixture without importing `src`? | No: that part does not enter P-3                              |
| P-4      | Did any family need another family's file?                      | Yes: merge those two units; lane F copies the corrected split |
| P-6      | Can every P-8 unit run with no shared file?                     | No: finish the split first                                    |
| P-7      | Did joining or the new closures change any P-5 result?          | Yes: rerun P-5 and tell lane A                                |
| P-8      | Which groups needed a new kind of node?                         | Any: an architecture review before P-9                        |
| P-9      | Does any string have a reason only its author would accept?     | Yes: it goes to the owner by name in A2c                      |
| P-10     | Did an attack find a case that changes the structure?           | Yes: back to P-6 once; a second time goes to the owner        |

---

#### Lane A: Amendment

**Where drafts live:** `.agent/analysis-and-reports/amendment-0.12.0/<clause>.md`, one file per unit, each with its status under its title. `docs/SPECIFICATION.md` changes only in A4a, because the SPEC-CC-3 check fails on any text its latest approval does not match.

**Every draft states:** the clause's new text, what it replaces, the evidence by test name, and what breaks if the owner says no. Tables are generated from the prototype's checks where one exists.

**Common to every drafting unit:**

- **Starting failure:** a required item, named in the metric, has no text.
- **Done when:** every item in the metric has text, and `pnpm exec markdownlint-cli2 <file>` and `pnpm exec prettier --check <file>` exit 0.

##### Wave A-1 (parallel; may start at P-5's step back)

These rest on evidence, not on the coverage map.

| ID and outcome                                | Clauses                                                                  | Owns (in the draft folder) | Metric: today, target                                      | Est.   | Reviewer                  |
| --------------------------------------------- | ------------------------------------------------------------------------ | -------------------------- | ---------------------------------------------------------- | ------ | ------------------------- |
| **A1a** Words the tables use                  | Section 3 classes; the owner's decisions of 20 November                  | `vocabulary.md`            | Decisions not in text: to be counted, 0                    | 12 min | docs-adr-expert           |
| **A1b** Closed by value, and how it is proved | SPEC-P-1, SPEC-G-4, SPEC-P-8's trimming                                  | `closure-and-proof.md`     | Owner's answers of 25 November in text: 0, 2               | 15 min | architecture-expert-wilma |
| **A1c** Workspaces and seams                  | SPEC-N-2, SPEC-AR-4                                                      | `seams.md`                 | Units with a home: 0, all in SPEC-AR-4                     | 12 min | architecture-expert-fred  |
| **A1d** Entry points                          | SPEC-N-4: inputs, outputs, `Result`, how each schema is addressed        | `surface.md`               | Entry points typed: 0, all                                 | 15 min | architecture-expert-betty |
| **A1e** Run report and endpoint definitions   | SPEC-N-4, SPEC-PR-8, SPEC-P-1, P-6, P-7 and P-8 reporting                | `report-and-endpoints.md`  | Report entries defined: 0, all five clauses                | 12 min | type-expert               |
| **A1f** Check changes at the swap             | SPEC-G-3                                                                 | `checks.md`                | Checks with a stated fate: 0, every CI job and `qg` script | 12 min | config-expert             |
| **A1g** Capability and home                   | SPEC-C-1 additions, SPEC-C-2, section 10, section 11, SPEC-G-2, SPEC-P-3 | `capability-and-home.md`   | Items: 0, 6, with SPEC-G-2 as its own question             | 10 min | assumptions-expert        |
| **A1h** What the two proofs show              | A new round-trip clause                                                  | `what-returns.md`          | Proofs stated in text: 0, 2 (P5g, P5h)                     | 10 min | architecture-expert-wilma |

- **A1f:** SPEC-G-3 says removing or replacing a check amends the document. List the five `adr-036-*` rules and `boundaries/dependencies` (replaced by S05's seams), the picture lists that shrink at the swap, `character`, `test:snapshot`, `test:gen`, `test:transforms`, the old core's dependency rules, and what replaces each. Say in plain words that approving it retires `test:transforms`.
- **A1h:** the clause states what P5g and P5h show, judged outside Castr, with only the declared differences. It promises no cycle yet, does not settle the unit maps of SPEC-C-2, and adds no input.
- **A1g's six items:** `openapi3-ts` removed and no structural OpenAPI reading outside Castr; JSON Schema 2020-12 output brought forward; section 10's "early in the course"; room for an MCP tool definition; SPEC-G-2 covers what travels to OCE, not Practice tooling that stays behind; SPEC-P-3 keeps its vocabulary declaration for standalone documents, while schemas embedded for a consumer carry the standard 2020-12 address and the report says so.
- **A1c, A1d, A1e and A2c leave room for lane Z:** directories `zod-reader` and `openapi` in the seams; endpoint data as one public type that can be given as well as written; and `grammar/uri` may print a reference.
- **A1d also settles** OCE's requests 1 to 6 at the head of lane R, among them a public editing surface on the model (shown by P5f), that static nesting stops where a schema refers to itself, and that address-keyed exports satisfy B.4's "the type Castr exports for that component".

##### Wave A-2 (parallel; after P-10, and A1a for the tables)

| ID and outcome                                             | Clauses                 | Owns                   | Metric: today, target                                                              | Est.   | Reviewer                  |
| ---------------------------------------------------------- | ----------------------- | ---------------------- | ---------------------------------------------------------------------------------- | ------ | ------------------------- |
| **A2a** Shapes                                             | SPEC-N-1, shape half    | `model-shapes.md`      | Elements described: 0, all                                                         | 15 min | type-expert               |
| **A2b** Boundaries, root and record                        | SPEC-N-1, boundary half | `model-boundaries.md`  | As above                                                                           | 15 min | architecture-expert-betty |
| **A2c** Strings kept as text                               | SPEC-AR-3 exceptions    | `string-exceptions.md` | Strings listed by name: 0, all P9j lists. Files allowed to read characters: 0, all | 10 min | architecture-expert-fred  |
| **A2-0** The gap is listed (first)                         | SPEC-N-5                | `rows-gap.md`          | Oak constructs with no row, generated from the picture: uncounted, listed          | 8 min  | type-expert               |
| **A2d** Rows: scalars, literals, references                | SPEC-N-5                | `rows-scalars.md`      | Its share of A2-0's list: all, 0                                                   | 15 min | type-expert               |
| **A2e** Rows: objects, arrays, choices, bounds             | SPEC-N-5                | `rows-structures.md`   | As above                                                                           | 15 min | type-expert               |
| **A2f** Rows: annotations, in all columns                  | SPEC-N-5                | `rows-annotations.md`  | As above                                                                           | 10 min | type-expert               |
| **A2g** Rows: document structure, Zod and endpoint columns | SPEC-N-5                | `rows-document.md`     | As above                                                                           | 15 min | architecture-expert-betty |
| **A2h** Rows: the JSON Schema column                       | SPEC-N-5                | `rows-json-schema.md`  | As above                                                                           | 12 min | type-expert               |

**Rows note.** Appendix B holds 20 rows today. A2-0 counts the gaps from `pnpm picture`'s list of rows Oak uses (74 by record). Write rows only for what Oak's v1 needs. `example: x` is written `examples: [x]` in Zod metadata and JSON Schema, the spelling OCE serves today.

**A2c** lists every string kept as text and every file allowed to read characters: JSON Pointer, URI reference, path template, status, media type, decimal numbers, source scalars and line positions, and the case of header names. The model holds 43 strings in a grammar, `root.ts` included, each in a named class with its reason. A2c runs after P9s.
SPEC-N-5 stays open for the rest, so SPEC-PR-6 still stops Castr being advertised until lane T finishes.

##### Waves A-3 to A-5

| Wave               | ID and outcome                                                                               | Owns                                 | Done when                                                                                                                                        | Metric: today, target             | Est.        | Reviewer                 |
| ------------------ | -------------------------------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------- | ----------- | ------------------------ |
| A-3, serial        | **A3a** One text                                                                             | `assembled.md`                       | Every clause cited exists; no clause has two wordings                                                                                            | Clauses owed an answer: 10, 0     | 15 min      | docs-adr-expert          |
| A-3, then parallel | **A3b to A3e** Attacks: architecture (fred), type system, assumptions, evidence against text | None: findings only                  | Each finding quotes the text and gives a failing example                                                                                         | Open findings: unknown, 0         | 15 min each | These are the review     |
| A-4, parallel      | **A4-fix** One author per clause file with findings                                          | That clause's file                   | Every finding accepted or answered with a reason                                                                                                 | Unanswered findings: 0            | 10 min each | The attacker             |
| A-5, serial        | **A4a** The text in place                                                                    | `docs/SPECIFICATION.md`, on a branch | The only failure of `pnpm --filter @engraph/agent-tools validate-specification-approval` is the missing approval; prettier and markdownlint pass | Same                              | 10 min      | release-readiness-expert |
| A-5                | **M1.3** The text survives OCE's formatter (lane M holds the row)                            | None                                 | OCE's Prettier and markdownlint leave a copy unchanged                                                                                           | Bytes changed: unknown, 0         | 6 min       | docs-adr-expert          |
| A-5                | **A4b** The request to the owner                                                             | One page, not committed              | It names the version, what changes, the evidence, the digest, and what refusal costs                                                             | Questions put: 1                  | 8 min       | prose-expert             |
| A-5                | **A4c** The approval recorded                                                                | Change log row, status and version   | The same validator exits 0                                                                                                                       | Approval records for 0.12.0: 0, 1 | 5 min       | code-expert              |

**A-3 to A-5 notes**

- **One hosted review round comes before the owner is asked.** Version 0.10.0 was approved before any hosted review and needed 0.10.1 the same day.
- **Digest:** `awk '/^## Change log/{exit}1' docs/SPECIFICATION.md | shasum -a 256`. I ran it on 0.11.1 and it matches the recorded value.
- **A4c runs only after the owner's typed words name the version** (SPEC-CC-2). Approving this plan, a merge, or "I approve 0.12.x" is not approval. Record the words exactly, the approver, the date and the digest.
- **Any change to the text after approval voids it** and needs a new version.
- `design/model-prototype` must never be deleted while the amendment cites it. Cite the commit.

**End-of-wave step backs**

| After | Question                                                     | What the answer changes                                                                                          |
| ----- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| A-1   | Does any clause decide something the evidence does not show? | Yes: cut it, or send lane P one unit to show it                                                                  |
| A-2   | Is every row needed by the first landing?                    | No: cut it; SPEC-N-5 keeps it open                                                                               |
| A-3   | Would a finding change the model itself?                     | Yes: return to P-6; the draft is closed, not patched                                                             |
| A-4   | Are findings now about wording only?                         | Yes: ask the owner. No: one more round, then tell the owner what does not settle                                 |
| A-5   | Did the owner approve, refuse, or approve in part?           | Approve: lane S starts. Refuse: S stays shut. Part: cut to the approved clauses and ask again with a new version |

---

##### Wave A-6: the second approval (parallel drafts beside X, then serial)

The first version carries the whole model and the rows the first landing needs. The rows for the rest of OpenAPI 3.1 and 3.2, which lane T builds, follow in a second version, because SPEC-N-5 admits rows by amendment and no code may assume one.

**In every draft of rows:** each check that Castr writes as a function carries a label stored as data, and the row states how the reader treats that label.

**SPEC-FV-2 gains a rule in this version:** a media key that lists two types. OpenAPI does not allow it, and no clause
refuses it. A6d drafts it, T3.3 judges it and T3.8 reads it.

| ID and outcome                                                   | Waits for               | Owns (new draft folder)                                              | Done when             | Metric: today, target        | Est.   | Reviewer                  |
| ---------------------------------------------------------------- | ----------------------- | -------------------------------------------------------------------- | --------------------- | ---------------------------- | ------ | ------------------------- |
| **A6-1** Rows for T1's schema constructs (T1.1 to T1.9)          | A-5                     | `rows-t1-schemas.md`                                                 | As A-2's common check | Constructs with rows: 0, all | 15 min | type-expert               |
| **A6-2** Rows for T1's document constructs (T1.10 to T1.17)      | A-5                     | `rows-t1-document.md`                                                | Same                  | 0, all                       | 15 min | architecture-expert-betty |
| **A6a** Rows for T2b, value constraints (T2.6 to T2.11)          | A-5                     | `rows-constraints.md`                                                | As A-2's common check | Constructs with rows: 0, 6   | 12 min | type-expert               |
| **A6b** Rows for T2b, references and formats (T2.12 to T2.15b)   | A-5                     | `rows-references-formats.md`                                         | Same                  | 0, all                       | 15 min | type-expert               |
| **A6c** Rows for T2b, the rest (T2.16 to T2.20)                  | A-5                     | `rows-carried.md`                                                    | Same                  | 0, 5                         | 12 min | type-expert               |
| **A6d** Rows for T2c, parameters and bodies (T2.21 to T2.25)     | A-5                     | `rows-parameters-bodies.md`                                          | Same                  | 0, 5                         | 12 min | architecture-expert-betty |
| **A6e** Rows for T2c, components and references (T2.26 to T2.32) | A-5                     | `rows-components.md`                                                 | Same                  | 0, 7                         | 14 min | architecture-expert-betty |
| **A6f** One text                                                 | A6-1 to A6e             | `assembled.md`; it takes in lane Z's clauses if ZA1 to ZA7 are ready | As A3a                | Wordings per clause: one     | 12 min | docs-adr-expert           |
| **A6g** One attack, evidence against text                        | A6f                     | None: findings only                                                  | As A3b to A3e         | Open findings: unknown, 0    | 15 min | type-expert               |
| **A6h** In place, with the request to the owner                  | A6g, findings cured     | `docs/SPECIFICATION.md` on a branch                                  | As A4a, M1.3 and A4b  | Questions put: 1             | 15 min | release-readiness-expert  |
| **A6i** The approval recorded                                    | The owner's typed words | Change log row                                                       | As A4c                | Approval records: 0, 1       | 5 min  | code-expert               |

**Step back after A-6:** Does any row need a model change? Yes: it returns to lane A's model clauses before lane T starts. No: lane T starts on approval. A surface gap that R2 finds goes in its own small version, approved before X; A-6 does not hold X.

### C2. Lanes S and F: spine, families and boundaries

#### Assumptions

1. The approved amendment fixes the model, seams, public surface, B-rows and string exceptions before S01. I use the prototype's names (`Shape.kind`, `Exact`, `Edge`, `Part`, `Use`; `design/model.ts`, `design/boundary.ts`). If the amendment renames them, only S07 and S08 change.
2. Lane P or A closes the prototype gaps that S07 and S08 copy:
   - one root joining schemas and boundaries
   - a slot for `example`
   - a source-place record
   - corrected closures
3. **Every S and F unit starts by porting its prototype file and test** from `D/slice/`, named for the same family, then adds what the product needs: the rejection frame, exact numbers, the run report. Resize lane F after F01. A port also needs these files outside `D/`, at commit `6ef235ae` of `design/model-prototype`: JSON Schema's official tests in `lib/tests-transforms/__fixtures__/json-schema-test-suite/`, with their line in `.prettierignore`, their check in `agent-tools/src/validators/corpus-provenance/`, and their licence and notices in `ATTRIBUTION.md`, `docs/THIRD_PARTY_NOTICES.md` and `docs/third-party-licences/`; `oas-format-registry-2026-12-17.json` and its entry in `provenance.json`, in `lib/tests-picture/__fixtures__/definitions/`, with the count of 21 pins in `lib/tests-picture/rows/published-rows.e2e.test.ts`; the development dependencies `js-yaml` and `zod-4-5` in `lib/package.json` and the lockfile; and `testTimeout: 30000` in `lib/vitest.picture.config.ts`.
4. **Started before approval:** S03, S04, S09 to S11, S13 and S15 to S19 assume no answer about the model, so they are written on the prototype branch under `D/spine/`, beside P-6 to A-5. The lane P integrator declares `js-yaml` and `fast-uri` as development dependencies on that branch, and they do not stay in `lib`. S01 moves the files into `core/`; after approval their rows need only the move and their own command.
5. **Seam proposal (SPEC-N-2):** one new workspace, `core/`, package `@engraph/castr-core`.
   - Each concept is a directory with one `index.ts`: `model` (with `model/document`), `source`, `grammar/uri`, `grammar/http`, `exact`, `reader`, `tree`, `zod`, `typescript`, `json-schema`, `endpoints`, `report`, `result`, `rejection`, `view`, `edit`, `embed`, `compile`.
   - Directory edges are enforced by dependency-cruiser. Splitting into packages later means moving directories.
   - The proof lives in `core/proof/`. It may import only `core/src/index.ts` and the writer tables.
   - One workspace costs one set of coverage thresholds, one knip file and one boundary file. Each further one repeats all three (`ci.yml`, "Assert every workspace produced a coverage report").
6. Lane U delivers the type-checked string counter with a path argument. S02 points it at `core/src`. A more complete counter is in `lib/tests-picture/strings/` on `design/model-prototype`, at commit `6ef235ae`: it also sees text measured by `length`, given to `Number` or handed to the TypeScript compiler as code. It is outside `D/`, so it is taken before S02 points the counter at the new core.
7. Work sits on one unmerged branch with a draft pull request to `main`, because `ci.yml` runs only for pull requests to `main`.
8. Canonical form: `type` beside `enum` or `const` becomes one `values` shape holding only the constants that type allows. If the amendment keeps both parts, F03 depends on F02.
9. `example` is written to `.meta` as the amendment's row states. Appendix B.3 covers only `default` and `format: uri`.
10. Oak's v1 is the only corpus. v0-only constructs (`allOf`, the empty schema) go to lane T.
11. Node 24 is active in each worktree (24.22.2 is installed under nvm) and `pnpm install` has run.

#### Fields shared by every unit

| Field               | Value                                                                                                                                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Conceptual boundary | The concept named in the Unit cell, and nothing beside it                                                                                                                                                     |
| Files not to touch  | Everything outside "Owns". Always the integrator's: `core/package.json`, `pnpm-lock.yaml`, `core/eslint.config.ts`, `core/src/index.ts`, and each directory's `index.ts` after its wave lands. Never `lib/**` |
| Parallel with       | Every other unit in its wave                                                                                                                                                                                  |
| `V x`               | `pnpm --filter @engraph/castr-core exec vitest run x`                                                                                                                                                         |
| `P x`               | `pnpm --filter @engraph/castr-core exec vitest run --config vitest.proof.config.ts x`                                                                                                                         |
| Done when           | The named command exits 0, and so do `pnpm --filter @engraph/castr-core type-check`, `… exec eslint <owned files>` and `… count:strings` (prints 0)                                                           |
| Break control       | Every writer and harness unit swaps in one broken entry and asserts that the proof fails                                                                                                                      |
| Step back           | Start, midpoint and before handover; also at 20 minutes, a second failed check, or a file outside "Owns"                                                                                                      |
| Estimate            | Total time, as Part A states, in minutes. These are guesses: writing is seconds at my rate, so reading and check loops dominate, and I have not timed those. Resize after S01 and S02                         |

**File limits that shaped the split:** six product files per directory, 220 lines per file, 45 lines per function, complexity 8 (`lib/eslint.config.ts`). The six counts `index.ts`, so S28 and S29 publish the whole directory tree for every F and T construct before any family starts, at most five files and an index in each. The new core adopts OCE's no-`throw` and package boundary rules from S05.

#### Lane S

##### Wave S1 (alone)

| Unit and outcome         | Owns                                                                                                                                                                           | First failing test                           | Steps                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Done when                                                                                    | Metric: today → target | Reviewer      | Est. |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- | ---------------------- | ------------- | ---- |
| **S01** Workspace exists | `core/` manifest, three tsconfigs, `tsdoc.json`, tsup and two vitest configs, `README.md`, `src/index.ts` with its test; `pnpm-workspace.yaml`, lockfile, root `tsconfig.json` | `src/index.unit.test.ts` imports the package | List the approved dependencies and ranges in `core/README.md`: `typescript`, `js-yaml`, `fast-uri`; dev: `zod`, `ajv`, `ajv-formats`, `@hyperjump/json-schema`, `openapi-fetch ^0.17.0`. The integrator adds each in the landing that first imports it, or `knip` refuses it. Start on OCE's versions: `vitest` and its coverage package `^5.0.5`, `tsup ^9.0.0`, with the `esbuild` floor at `^0.28.2`. Both test configs fail when they find no test; the default one covers `src` and `eslint-rules`, the proof one `proof`. Cobertura reporter and coverage thresholds as in `agent-tools/vitest.config.ts`: CI asserts that each workspace has a report, and `test:coverage` fails below the thresholds | `pnpm install --frozen-lockfile` and `pnpm --filter @engraph/castr-core build test:coverage` | Workspaces: 2 → 3      | config-expert | 12   |

**Step back S1.** _Did the manifest need anything the amendment's seams do not name?_ Yes: return to lane A. No: S2 starts with the dependency list frozen.

##### Wave S2 (after S01)

Land S02 to S05 first. S06 and S07 land last, so product code never lands ahead of its rules. The integrator adds each rule's one config line. Each export lands with a test or consumer that imports it; no `knip` ignore is added.

| Unit and outcome                                    | Owns                                                                                                                                                       | First failing test                                                                                                                                | Steps                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Done when                                                                                                                                                                                      | Metric: today → target               | Reviewer                 | Est. |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ------------------------ | ---- |
| **S02** All gates see `core`                        | `turbo.json`, `core/package.json` scripts, root `package.json`, `.github/workflows/ci.yml`, `core/knip.ts`, `core/scripts/*`, base `core/eslint.config.ts` | The turbo dry run below                                                                                                                           | Add `test:proof` to turbo, `test:all` and the `proof-suites` job; list the corpus under `lib/tests-transforms/__fixtures__/corpus/**` as an input of `test`, `test:coverage` and `test:proof`; give `lint`, `test`, `test:coverage`, `test:gen`, `test:picture`, `knip`, `depcruise` and both `madge` tasks `dependsOn: ["^build"]`, or turbo replays a stale pass when `core` changes; add `core` to `packaging:check`; run `count:strings` in `qg` and CI; wire `count:strings` and `progress` | `pnpm exec turbo run build type-check lint test test:coverage test:proof madge:circular madge:orphans depcruise knip --filter=@engraph/castr-core --dry=json` shows a real command for all ten | Gates wired: 0 → 10                  | config-expert            | 14   |
| **S03** String ban, type-checked                    | `core/eslint-rules/string-ban*`, `src/grammar/cursor.ts`                                                                                                   | RuleTester: each form outside the allow-list reported, by type not method name                                                                    | An allow-list: a value typed as a string, `any` or a generic that may be a string may only be compared whole, stored, used as a Map or Set key, or passed to Castr's own functions or the one allowed factory call. Everything else is reported, spread, `for…of`, `String(x)`, `+=` and `JSON.stringify` among them. Exempt only the files the amendment names, which read through `Cursor`                                                                                                     | `V eslint-rules/string-ban`                                                                                                                                                                    | Forms caught: 0 → all listed         | type-expert              | 15   |
| **S04** Factory holes closed                        | `core/eslint-rules/compiler-access*`, `src/tree/compiler.ts`                                                                                               | RuleTester: seven factory calls that print unchecked text are reported, among them `createTypeReferenceNode` and `createPropertyAccessExpression` | An allow-list: no factory is reachable outside `src/tree/compiler.ts`. Inside it the only non-literal text goes to `createStringLiteral`; numbers must be finite; `createSourceFile` takes only an empty text; `transpile*`, `getText` and synthetic comments are banned                                                                                                                                                                                                                         | `V eslint-rules/compiler-access`                                                                                                                                                               | Holes open: 9 known → 0              | type-expert              | 10   |
| **S05** Seams and old-new ban                       | `core/.dependency-cruiser.cjs`, `core/eslint-rules/seams*`                                                                                                 | Fixture importing `../../lib/src` is reported                                                                                                     | Allow-list of directory edges; cruise `src`, `proof` and `eslint-rules`; forbid `core` importing `lib`, always; fail on circular imports and orphans                                                                                                                                                                                                                                                                                                                                             | `V eslint-rules/seams` and `pnpm --filter @engraph/castr-core depcruise`                                                                                                                       | Old-new imports: 0 → 0, now enforced | architecture-expert-fred | 10   |
| **S05b** One door from `lib` to `core` (integrator) | One line of `lib/.dependency-cruiser.cjs`                                                                                                                  | A planted import of `core` from `lib/src` is reported                                                                                             | Allow `core` only from the picture's `new-generator.ts`; X2.3 widens it to the entry point and command line                                                                                                                                                                                                                                                                                                                                                                                      | `pnpm --filter @engraph/castr depcruise`                                                                                                                                                       | Doors: 0 → 1                         | config-expert            | 8    |
| **S06** Result and located rejection                | `src/result/*`, `src/rejection/*`, `src/source/node.ts`                                                                                                    | A rejection without a pointer does not compile (a fixture compiled in memory, asserting the diagnostic)                                           | `Result` as in OCE's `packages/core/result/src/result-type.ts`. Three closed kinds. Place = pointer steps, plus line and column **or** "given as a value". Many failures in one result                                                                                                                                                                                                                                                                                                           | `V src/rejection`                                                                                                                                                                              | Kinds typed: 0 → 3                   | type-expert              | 10   |
| **S07** Shape half of the model                     | `src/model/{constant,identity,shape,by-kind,said}.ts`                                                                                                      | Type test: a handler table missing one kind fails to compile (a fixture compiled in memory, asserting the diagnostic)                             | Transcribe the approved text; no logic, no default branch                                                                                                                                                                                                                                                                                                                                                                                                                                        | `V src/model`                                                                                                                                                                                  | Shape kinds typed: 0 → all approved  | type-expert              | 12   |

**Step back S2.** _Is the count 0 without any exemption the amendment does not name?_ No: stop and ask, per SPEC-AR-3. Also compare real times for S01 and S02 with the estimates, then split or merge later units.

##### Wave S3 (after S2)

| Unit and outcome                        | Owns                                        | First failing test                                                               | Steps                                                                                                                                                                                                                  | Done when                               | Metric: today → target                   | Reviewer                   | Est. |
| --------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ---------------------------------------- | -------------------------- | ---- |
| **S08** Boundary half and root          | `src/model/document/*`, the root included   | Type test: the root holds definitions, parts, entry, record                      | Transcribe; edges typed by target kind, the path template's own text kept beside its parts                                                                                                                             | `V src/model`                           | Part kinds: 0 → 12                       | type-expert                | 12   |
| **S09** Read text                       | `src/source/{from-text,lines}*`             | Duplicate key refused with line and column                                       | `js-yaml` `parseEvents` → `SourceNode` with offsets and number text; find duplicate keys in our code; set the depth limit and test it; failure is `NOT-READ` case 1                                                    | `V src/source/from-text`                | Oak's JSON equals `JSON.parse`: no → yes | openapi-expert (Castr)     | 14   |
| **S10** Read a value                    | `src/source/from-value*`                    | `undefined`, a cycle and `NaN` refused by pointer                                | Same `SourceNode`, no line or column                                                                                                                                                                                   | `V src/source/from-value`               | Inputs: 0 → 1                            | type-expert                | 8    |
| **S11** Pointer and reference           | `src/grammar/uri/{json-pointer,reference}*` | `~01`, `~2`, `%7E1` cases                                                        | Pointer by hand; URI parts by `fast-uri`                                                                                                                                                                               | `V src/grammar/uri`                     | RFC 6901 section 5 examples: 0 → all     | code-expert                | 10   |
| **S12** Path template                   | `src/grammar/uri/path-template*`            | `/a/{b` refused with its position                                                | By hand, to the model's `TemplatePart[]`, beside the template's own text                                                                                                                                               | `V src/grammar/uri/path-template`       | Oak paths: 0 → 32                        | code-expert                | 8    |
| **S13** Status and media type           | `src/grammar/http/{status-key,media-type}*` | `2XX`, `default`, `20`, `600` each decided                                       | By hand; media keeps its own text too (B.4 keys on it)                                                                                                                                                                 | `V src/grammar/http`                    | Oak keys: 0 → all                        | openapi-expert (Castr)     | 10   |
| **S14** Exact numbers                   | `src/exact/*`                               | `12345678901234567890` refused as a double; `0.1` and Oak's `0.2413793` accepted | Parse decimal text; `toDouble` succeeds when the double's shortest decimal form equals the source number                                                                                                               | `V src/exact`                           | Bounds silently rounded: 0               | code-expert                | 10   |
| **S15** Expression helpers and printing | `src/tree/{expressions,print}.ts`           | Quotes, U+2028, NUL, `${}` and `__proto__` survive printing and running          | String, number (minus node), key, object, array, value, call, const, import; `NoAsciiEscaping`; the whole module is printed once, over a parsed empty source file                                                      | `V src/tree/expressions src/tree/print` | Round trips: 0 → all                     | type-expert                | 12   |
| **S16** Type helpers and names          | `src/tree/{types,names}.ts`                 | Two `error.BAD_REQUEST`-like names give two identifiers                          | Property signature, literal, union, array, index signature; `createUniqueName` on a fixed literal, never a source name: it prints any text it is given, so the source name appears only as a string key                | `V src/tree/types src/tree/names`       | Unsafe names printed: 0                  | type-expert                | 10   |
| **S17** Oracle                          | `proof/oracle/*`                            | A value valid for closed `oneOf` is accepted after closing                       | ajv 2020, `ownProperties`, formats on, coercion off. Close raw JSON independently: `unevaluatedProperties` beside composition, otherwise `additionalProperties`. One closing file for each family, owned by the family | `P proof/oracle`                        | Unstated Oak objects closed: 0 → 17      | json-schema-expert (Castr) | 12   |
| **S18** Sampler                         | `proof/samples/*`                           | Every form in the list yields accepted and refused samples                       | Walk raw JSON; one sample file for each family, owned by the family; only the dispatch is frozen; add boundary values; no `__proto__`; no strings where `z.url()` and RFC 3986 differ                                  | `P proof/samples`                       | Forms sampled: 0 → 18                    | test-expert                | 15   |
| **S19** Independent boundary walk       | `proof/boundaries/walk*`                    | Counts of the pinned file                                                        | `JSON.parse`, then list address, method, id, parameters with serialisation, media, statuses, security requirements                                                                                                     | `P proof/boundaries/walk`               | Operations listed: 0 → 32                | openapi-expert (Castr)     | 10   |

**By hand or library**

| Grammar                             | Choice     | Why                                                                                     |
| ----------------------------------- | ---------- | --------------------------------------------------------------------------------------- |
| JSON Pointer, path template, status | Hand       | Tiny closed grammars; the spike's pointer parser took 8 lines                           |
| Media type                          | Hand       | The model wants type and subtype apart                                                  |
| URI reference                       | `fast-uri` | A large grammar. The spike named 4.2.4, but the override `fast-uri: '^3.1.9'` holds 3.x |
| Runtime expressions                 | Defer to T | Not present in Oak's v1                                                                 |

**Why `js-yaml`:** the judge uses `yaml` (`reader-cases.ts:28`), and the picture's README says Castr's reader does not. `js-yaml` 5.5.0 is already locked, and its published types give event offsets. If S09's first test shows that offsets or JSON coverage fall short, stop. The fallback is `yaml` in the reader and `js-yaml` in the judge.

**Step back S3.** _Do the oracle, sampler and walk import nothing from `core/src`?_ If one does, its proof is circular: rewrite it before S4.

##### Wave S4 (after S3)

| Unit and outcome            | Owns                                                                    | First failing test                                                                                                                                       | Steps                                                                                                                                                                                                                                                                                                        | Done when                | Metric: today → target           | Reviewer                   | Est. |
| --------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------ | -------------------------------- | -------------------------- | ---- |
| **S20** Reader frame        | `src/reader/frame/*`                                                    | A leftover keyword is rejected at its pointer                                                                                                            | `Taken` consumes keys; `finish()` rejects the rest. Known field → `NOT-YET-BUILT`; unknown fixed field or wrong JSON type → `NOT-READ` case 4                                                                                                                                                                | `V src/reader/frame`     | Silent drops: 0                  | architecture-expert-betty  | 14   |
| **S21** Zod frame           | `src/zod/{table,context,writer}.ts`, stubs in `src/zod/{kinds,shapes}/` | A missing table entry fails to compile                                                                                                                   | Mapped type over kinds, **and a second over every field of each part**, `Said` and each boundary part: an unbuilt field that is present returns `NOT-YET-BUILT`, so no constraint can vanish. Adding a field must fail to compile                                                                            | `V src/zod`              | Kinds with an entry: 0 → all     | zod-expert (Castr)         | 10   |
| **S22** TypeScript frame    | Same under `src/typescript/`, plus `document/` stubs                    | Same                                                                                                                                                     | Same                                                                                                                                                                                                                                                                                                         | `V src/typescript`       | Same                             | type-expert                | 10   |
| **S23** JSON Schema frame   | Same under `src/json-schema/`                                           | Same                                                                                                                                                     | As S21, with both tables. Output is a value; serialised once at the edge                                                                                                                                                                                                                                     | `V src/json-schema`      | Same                             | json-schema-expert (Castr) | 10   |
| **S24** Report entries      | `src/report/{entry,collect}.ts`                                         | An entry without construct, place, action and reason does not compile                                                                                    | Closed entry kinds for P-1, P-6, P-7, P-8                                                                                                                                                                                                                                                                    | `V src/report`           | Entry kinds: 0 → 4               | type-expert                | 8    |
| **S25** Decision harness    | `proof/run/{load,decide}*`                                              | A hand-written wrong validator is reported                                                                                                               | Compile, load and run; compare with ajv; check the returned value equals the input; name shape, sample and decisions                                                                                                                                                                                         | `P proof/run/decide`     | Planted faults caught: 0 → all   | test-expert                | 14   |
| **S26** Type agreement      | `proof/run/assignable*`                                                 | `string` written as `number`, an optional key dropped, and a property or the root typed `any` are each caught; assignability alone misses the last three | Both directions **and exact type identity with equal optional keys, refusing `any`**, for `z.input` and `z.output`, `strict`, with and without `exactOptionalPropertyTypes`                                                                                                                                  | `P proof/run/assignable` | Same, in 2 modes                 | type-expert                | 14   |
| **S27** Constraint deletion | `proof/deletion/*`                                                      | A constraint the writer leaves out fails by name                                                                                                         | List constraints from the **source** JSON. Delete each from the source and require ajv to flip on a sample; then delete its counterpart from the Zod and from the JSON Schema, a missing counterpart failing by name. Hold G-5's three routes, each computed from the source. One table file for each family | `P proof/deletion`       | Constraints silently uncaught: 0 | test-expert                | 18   |

**Step back S4.** _Can two authors each finish a family without opening the same file?_ If not, split the stub now; afterwards the tables are frozen.

##### Waves S5 and S6

| Wave, unit and outcome              | Owns                                                               | First failing test                       | Steps                                                                | Done when                                    | Metric: today → target        | Reviewer                              | Est. |
| ----------------------------------- | ------------------------------------------------------------------ | ---------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------- | ----------------------------- | ------------------------------------- | ---- |
| S5 **S28** Schema reader dispatch   | `src/reader/schema/**` as stubs                                    | Each keyword reaches its own file        | Order: kinds, composition, values, annotations, `finish()`           | `V src/reader/schema`                        | Keyword owners: 0 → all       | architecture-expert-betty             | 12   |
| S5 **S29** Document reader dispatch | `src/reader/document/**`, `src/reader/refusal/**` as stubs         | `paths` is reached, then `NOT-YET-BUILT` | One file per OpenAPI object                                          | `V src/reader/document`                      | Object owners: 0 → all        | openapi-expert (Castr)                | 12   |
| S5 **S30** Progress instrument      | `proof/progress/*`                                                 | Prints 0 of 18                           | Run Oak; count forms, nodes, operations and distinct `NOT-YET-BUILT` | `pnpm --filter @engraph/castr-core progress` | Baseline: 0/18, 0/1,294, 0/32 | test-expert                           | 10   |
| S6 **S31** Boolean, end to end      | `boolean` in the reader and three writers; `proof/cases/boolean/*` | The fixture's decisions disagree         | Read, write three outputs, sample, reject, delete, break             | `P proof/cases/boolean`                      | Forms: 0 → 1. Nodes: 0 → 17   | code-expert, type-expert, test-expert | 15   |

**Step back S5.** _Does any shared file still need editing to add a kind?_ Yes: fix the dispatch before the exemplar.

**Step back S6.** _How long did one family take, and which check was slowest?_ Over 20 minutes: split every family by output. One slow check: fix the harness first. Under half: merge small families. Then freeze `model`, `rejection`, `frame`, the tables, `proof/run` and the dispatch files of `proof/{oracle,samples,deletion}`.

#### Lane F

Each family owns its same-named file in the reader and writers, plus `proof/cases/<family>/` and its own file in `proof/{oracle,samples,deletion}`. Its fixture uses only landed leaves. A family is done when `P proof/cases/<family>` passes with:

- 0 disagreements against ajv
- 0 diagnostics in both type modes, with exact type identity
- every constraint the source states caught by deletion, from the family's own table
- at least one located rejection
- the break control

Below, **nodes** are my recount of Oak's 1,294 by form. They sum to 1,294.

##### Wave F1 (after S31)

| Unit and outcome                            | Owns                                             | First failing test                        | Steps and traps                                                                                   | Done when                                                       | Metric: today → target         | Reviewer                  | Est. |
| ------------------------------------------- | ------------------------------------------------ | ----------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------ | ------------------------- | ---- |
| **F01** Null, number, `maximum`             | `kinds/{scalar,number}.ts` ×4                    | `maximum` sample pair                     | `.lte`; refuse a bound no double holds. `maximum` is only on parameters                           | `P proof/cases/number`                                          | Forms +3, nodes +142           | zod-expert                | 12   |
| **F02** String and `format: uri`            | `kinds/string.ts` ×4                             | `not a uri` refused                       | `z.url()`; report P-8                                                                             | `P proof/cases/string`                                          | +2, +500                       | zod-expert                | 10   |
| **F03** `const` and `enum`                  | `values.ts` ×4                                   | `.options` on the generated enum          | **`z.enum` for several strings, `z.literal` for one**                                             | `P proof/cases/values`                                          | +2, +125                       | zod-expert                | 10   |
| **F04** Arrays, `minItems`                  | `kinds/array.ts` ×4                              | Empty array at `minItems: 1`              | `.element` must stay reachable                                                                    | `P proof/cases/array`                                           | +2, +138                       | zod-expert                | 10   |
| **F05** Objects: reader and Zod             | `kinds/object.ts` in reader and Zod              | Unknown key refused                       | `strictObject`, `.exactOptional()`; unstated policy closed and reported (P-1)                     | `P proof/cases/object-zod`                                      | +3, +244                       | zod-expert                | 14   |
| **F06** Objects: TypeScript and JSON Schema | Same file in those two writers                   | Optional key in both modes                | Test from hand-built model values, so F05 is not needed                                           | `P proof/cases/object-types`                                    | Outputs of F05's forms: 2 → 4  | type-expert               | 12   |
| **F07** References                          | `reference.ts` ×4                                | A component used twice is written once    | Never inline (PR-3); schema target by place                                                       | `P proof/cases/reference`                                       | +1, +93                        | architecture-expert-betty | 14   |
| **F08** Annotations                         | `annotations.ts`, `said.ts` ×3                   | `default` inserts nothing                 | `.meta({…})`; each `default` gives a P-6 warning with place, value and property; nothing in types | `P proof/cases/annotations`                                     | Oak `default` reported: 0 → 18 | zod-expert                | 12   |
| **F09** Document content                    | `document/{info,components}.ts`                  | `bearerAuth` is in the model              | `info`, servers, tags, external docs, security schemes                                            | `V src/reader/document/info src/reader/document/components`     | Root fields read: 0 → 7        | openapi-expert            | 12   |
| **F10** Paths and operations                | `document/{path-item,operation}.ts`              | Eight methods; `query` is `NOT-YET-BUILT` | `operationId`, tags, security, summary                                                            | `V src/reader/document/path-item src/reader/document/operation` | Operations read: 0 → 32        | openapi-expert            | 12   |
| **F11** Refusals 2, 3 and 5                 | `reader/refusal/{version,dialect,references}.ts` | 3.0.x names SPEC-C-3                      | First case that holds wins; nothing further is read                                               | `V src/reader/refusal`                                          | Cases: 1 → 4 of 5              | openapi-expert            | 14   |

**Step back F1.** _Did any family need a frozen file?_ If yes, stop F2, change the frozen file once, and re-run every landed family. Also read `progress`: 14 of 18 forms are expected.

##### Wave F2 (after F1)

| Unit and outcome                       | Owns                                                              | First failing test                                                                                           | Steps and traps                                                                                                                                                                                                                                                      | Done when                               | Metric: today → target           | Reviewer           | Est. |
| -------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | -------------------------------- | ------------------ | ---- |
| **F12** `anyOf` and type lists         | `any-of.ts` ×4                                                    | `["string","null"]`                                                                                          | One `some` meaning for both spellings                                                                                                                                                                                                                                | `P proof/cases/any-of`                  | +2, +17                          | zod-expert         | 12   |
| **F13** `oneOf`: reader, closure, Zod  | `one-of.ts`, `closure.ts`, Zod `one.ts`                           | A value matching two overlapping branches is refused                                                         | `z.xor`. Break control swaps in `z.union` and must fail                                                                                                                                                                                                              | `P proof/cases/one-of-zod`              | +1, +16                          | zod-expert         | 15   |
| **F14** `oneOf`: types and JSON Schema | Same file in those two writers; `proof/cases/one-of-overlap.json` | `additionalProperties` version refuses a valid value                                                         | `unevaluatedProperties: false`                                                                                                                                                                                                                                       | `P proof/cases/one-of-types`            | Outputs: 2 → 4                   | json-schema-expert | 12   |
| **F15** Maps                           | `kinds/object.ts` ×4 (F05 and F06 landed)                         | A value failing `S` is refused                                                                               | `.catchall(S)`; `propertyNames: {type: string}` writes nothing and uses the cited excuse; any other `K` is `NOT-YET-BUILT`; report P-7                                                                                                                               | `P proof/cases/map`                     | +1, +2                           | zod-expert         | 12   |
| **F16** Parameters                     | `parts/parameter.ts`                                              | Operation parameter overrides the path item's                                                                | Four locations, style defaults recorded as unsaid, ignored header names                                                                                                                                                                                              | `V src/reader/document/parts/parameter` | Parameters read: 0 → 77          | openapi-expert     | 14   |
| **F17** Bodies and media               | `parts/{body,media}.ts`                                           | `required` is kept                                                                                           | Encodings and `itemSchema` are `NOT-YET-BUILT`                                                                                                                                                                                                                       | `V src/reader/document/parts/body`      | Bodies: 0 → 1                    | openapi-expert     | 10   |
| **F18** Responses and headers          | `parts/{response,header}.ts`                                      | 302 with `Location` and no content                                                                           | Status never widened                                                                                                                                                                                                                                                 | `V src/reader/document/parts/response`  | Responses: 0 → 125 (31 + 1 + 93) | openapi-expert     | 12   |
| **F19** Recursion                      | `reference.ts` ×4 (F07 landed)                                    | Self-reference through an optional key, an array, a union and a map, and a two-step cycle, each with `.meta` | An inferred getter with `.exactOptional()` silently loses the key, so a getter on a cycle carries a return annotation built from the type Castr writes; a cycle outside an object key is a constant annotated `z.ZodType<D, D>`. Hand-made fixtures, as Oak has none | `P proof/cases/recursion`               | Cycles handled: 0 → 2            | type-expert        | 15   |

**Step back F2.** _Does `progress` say 18 of 18 and 1,294 of 1,294, and does the `z.union` swap fail?_ If not, the family owner fixes it before F3. Forms alone do not mean done.

##### Wave F3 (after F2)

| Unit and outcome                          | Owns                                       | First failing test                                                                                           | Steps and traps                                                                                                                                                                                                                                                  | Done when                          | Metric: today → target                | Reviewer                 | Est. |
| ----------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------- | ------------------------ | ---- |
| **F20** `paths` and `operations`          | `typescript/document/{paths,operation}.ts` | Absent methods are `?: never`                                                                                | Lower-case names, as B.4 fixes                                                                                                                                                                                                                                   | `P proof/cases/paths-types`        | Operations typed: 0 → 32              | type-expert              | 12   |
| **F21** Parameter and body types          | `typescript/document/inputs.ts`            | A location is optional unless it holds a required one                                                        | B.4 rows                                                                                                                                                                                                                                                         | `P proof/cases/input-types`        | 0 → 77 + 1                            | type-expert              | 12   |
| **F22** Response and header types         | `typescript/document/responses.ts`         | Numeric 200; text `default`                                                                                  | No content → `content?: never`                                                                                                                                                                                                                                   | `P proof/cases/response-types`     | 0 → 125                               | type-expert              | 12   |
| **F23** `components`, `webhooks`, `$defs` | `typescript/document/components.ts`        | Two empty records                                                                                            | A document holding `webhooks` or `$defs` follows the amendment's row, otherwise `NOT-YET-BUILT`                                                                                                                                                                  | `P proof/cases/component-types`    | Root types: 2 → 5                     | type-expert              | 10   |
| **F24** Zod module by address             | `zod/document/{module,responses}.ts`       | `components["error.BAD_REQUEST"]`                                                                            | Objects keyed by source text; static types inferred, except at a cycle's edge, where nesting stops; never `Record<string, ZodType>`; the address is the stable inline name                                                                                       | `P proof/cases/zod-module`         | Response schemas addressable: 0 → 124 | zod-expert               | 14   |
| **F25** Zod for inputs and headers        | `zod/document/inputs.ts`                   | Parameters grouped by location, and each exported alone without its optionality; `required` is endpoint data | No coercion (P-2)                                                                                                                                                                                                                                                | `P proof/cases/zod-inputs`         | 0 → 77 + 1 + 1                        | zod-expert               | 12   |
| **F26** JSON Schema by address            | `json-schema/document/*`                   | A bundled schema stands alone in ajv                                                                         | `$defs` for used components only; several addresses can be bundled under one root `$defs`, which an MCP tool needs; the MCP SDK drops a Zod output whose root is a choice of objects, so MCP takes the JSON Schema there; `$schema` as P-3 or its amendment says | `P proof/cases/json-schema-module` | 0 → 206 (124 + 77 + 1 + 1 + 3)        | json-schema-expert       | 14   |
| **F27** Endpoint definitions              | `src/endpoints/*`                          | Set equals S19's walk                                                                                        | Data, then one module: method, template, id, parameters, body, every status, security                                                                                                                                                                            | `P proof/cases/endpoints`          | 0 → 32                                | architecture-expert-fred | 14   |
| **F28** Validity rules 1 to 5             | `reader/refusal/rules.ts`                  | Duplicate `operationId` refused at both places                                                               | All failures reported together                                                                                                                                                                                                                                   | `V src/reader/refusal/rules`       | Rules: 0 → 5 of 7                     | openapi-expert           | 14   |

**Step back F3.** _Could OCE's response map and tool generator be fed from these modules alone?_ For each "no", add the missing address or field now. Cut any export no row uses.

##### Wave F4 (after F3)

| Unit and outcome                                      | Owns                                                  | First failing test                                      | Steps and traps                                                                                                               | Done when                        | Metric: today → target                    | Reviewer                  | Est. |
| ----------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | ----------------------------------------- | ------------------------- | ---- |
| **F29a** Read: document to model                      | `src/compile/read*`                                   | A broken input gives rejections and no model            | Text or value in; model and data out                                                                                          | `V src/compile/read`             | Entry points: 0 → 1                       | architecture-expert-fred  | 10   |
| **F29b** Write: model to outputs, with the run report | `src/compile/write*`, `src/report/{limits,render}.ts` | An edited model is written                              | Model in; modules, data and report out, the report as data. P-7 and P-8 stated once; each default and supplied closure listed | `V src/compile/write src/report` | Oak entries: 0 → 18 defaults, 17 closures | architecture-expert-fred  | 14   |
| **F30** Public typed view                             | `src/view/*`                                          | Operation and schema facts read without an OpenAPI type | Read-only view over the model; no `openapi3-ts` name                                                                          | `V src/view`                     | OCE need met: no → yes                    | type-expert               | 14   |
| **F30b** Public editing                               | `src/edit/*`                                          | An unknown operation is a located rejection             | Select operations; add a property to a response; each returns a new model. Ported from P5f                                    | `V src/edit`                     | OCE's `oakUrl` addable: no → yes          | architecture-expert-betty | 14   |
| **F31** Embeddable schemas                            | `src/embed/*`                                         | A foreign module imports one address and uses it        | A typed import of an address. No syntax-tree form: OCE imports schemas and never prints them                                  | `P proof/cases/embed`            | Forms: 0 → 1                              | type-expert               | 12   |
| **F32** Awkward names                                 | `proof/cases/names/*`                                 | `class`, `string`, `error.BAD_REQUEST`, `__proto__`     | Fix only in `src/tree/names.ts`, which this unit owns here. Inserting a component changes no other address                    | `P proof/cases/names`            | Colliding or lost names: 0                | zod-expert                | 10   |

**Step back F4.** _Is the public surface exactly what the amendment approved?_ If more, remove it. If less, return to the owner with the missing use.

##### Wave F5 (after F4): whole-document proof

These units own tests only. A fault goes back to its family's owner.

| Unit and outcome                              | Owns                                                                                                                                                                           | First failing test                                                                                                                       | Done when                                                                                                                                          | Metric: today → target                                                                                                                                                     | Reviewer                   | Est. |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ---- |
| **F33** Decisions                             | `proof/corpus/decisions*`                                                                                                                                                      | Breaks: `z.url()` lost; a `maximum` dropped                                                                                              | `P proof/corpus/decisions`: Zod and JSON Schema, for responses, parameters, body and header                                                        | Disagreements: unmeasured → 0                                                                                                                                              | test-expert                | 12   |
| **F34** Types                                 | `proof/corpus/types*`                                                                                                                                                          | Breaks: an optional key dropped; the root typed `any`. `declaration: true` is set, so an inferred module too large to emit fails here    | `P proof/corpus/types`, 2 modes                                                                                                                    | Diagnostics: unmeasured → 0                                                                                                                                                | type-expert                | 10   |
| **F35** Deletion                              | `proof/corpus/deletion*`                                                                                                                                                       | Break: a bound left out of the Zod                                                                                                       | `P proof/corpus/deletion`                                                                                                                          | Every source constraint is caught in both outputs or excused by a named G-5 route; one neither distinguished nor excused fails; all three counts printed: unmeasured → all | test-expert                | 14   |
| **F36** Boundaries                            | `proof/corpus/boundaries*`                                                                                                                                                     | One altered status in each of the `paths` module, the Zod addresses and the endpoint data is caught, and a security AND-group read as OR | `P proof/corpus/boundaries`                                                                                                                        | Operations matching: 0 → 32                                                                                                                                                | openapi-expert             | 10   |
| **F37** Determinism                           | `proof/corpus/determinism*`                                                                                                                                                    | Two processes, two time zones                                                                                                            | `P proof/corpus/determinism`                                                                                                                       | Differing bytes: 0                                                                                                                                                         | code-expert                | 8    |
| **F38** OCE's uses (takes over R1.3 and R1.4) | `proof/consumer/*`                                                                                                                                                             | `createClient<paths>` plus `.element.options` and `.shape.x.unwrap().options`                                                            | `P proof/consumer`                                                                                                                                 | Uses compiling: 0 → 6 client assertions (R1.3) and 4 nested shapes (R1.4)                                                                                                  | type-expert                | 14   |
| **F39** The picture can run the new core      | `lib/tests-picture/cases/new-generator.ts`, `cases/right/new/*` filled with what the new core does now, `lib`'s development dependency on `core` and the lockfile (integrator) | The new generator converts nothing                                                                                                       | `PT cases` runs both generators and prints the new core's cells; a changed `core/src` file changes the turbo hash of `@engraph/castr#test:picture` | Generators: 1 → 2                                                                                                                                                          | architecture-expert-barney | 10   |

**Step back F5.** _Are all of SPEC-C-1 part 1's proofs green on one commit, and what `NOT-YET-BUILT` remains reachable?_ Green: lane X may start once R2's step back is also done, and the printed list is lane T's input. Not green: X waits. No capability is advertised until that list is empty (SPEC-PR-6).

##### Wave F6 (after F5): mutation testing

The owner, 19 December 2026, 07:58:34 UTC: "once the fundamen functionality is proven it was always the intention to configure mutation testing". Lane X does not wait for this wave.

| Unit and outcome                            | Owns                                                                               | First failing test                                           | Done when                                                                               | Metric: today → target                              | Reviewer    | Est. |
| ------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------- | --------------------------------------------------- | ----------- | ---- |
| **F40** Mutation testing runs on `core/src` | `core/` mutation configuration, its script and development dependency (integrator) | A planted test that asserts nothing leaves its mutants alive | The script exits 0 on `core/src` and prints the score and each surviving mutant by file | Mutation score of `core/src`: unmeasured → recorded | test-expert | 15   |

**Step back F6.** _Which surviving mutants show a proof that cannot fail?_ Each is a unit for its family's owner, under 20 minutes. None: record the score and go on.

#### Cover of OCE's 14 capability rows

| Row                                      | Units                                                                                                  |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 1 Document as a value, located rejection | S06, S09, S10, S20, S28, S29, F09, F11, F28, F29a                                                      |
| 2 TypeScript module                      | S08, S16, S22, F10, F16 to F18, F20 to F23, F38                                                        |
| 3 Root type names                        | **No Castr work:** B.4 fixes lower case, so OCE writes `export type { paths as Paths }`. F38 proves it |
| 4 Zod by component, static nesting       | S15, S21, F03 to F05, F07, F24, F32, F38                                                               |
| 5 Zod by operation, status, media        | F18, F24                                                                                               |
| 6 Stable inline names                    | F24, F32; the name table is OCE's                                                                      |
| 7 Endpoint definitions                   | S12, S13, S19, F10, F27, F36                                                                           |
| 8 Embeddable expressions                 | F31                                                                                                    |
| 9 JSON Schema                            | S23, F06, F14, F26, F33                                                                                |
| 10 Annotations                           | F08                                                                                                    |
| 11 Constructs                            | S14, S31, F01 to F08, F12 to F15, F19, F35. `allOf` and the empty schema: lane T                       |
| 12 Non-200, headers, bodies              | F17, F18, F21, F22, F25                                                                                |
| 13 Deterministic output                  | S02 to S05, S15, F37. OCE's own formatter handles layout                                               |
| 14 Public types, decoration              | S07, F30, F30b                                                                                         |

S11, S17, S18, S24 to S27, S30 and F34 serve every row as proof or plumbing.

### C3. Lanes X and T: swap and totality

#### Assumptions

1. `C` is the Castr repository. `N` is the new core's workspace root and `@N` its package name: `core/` and `@engraph/castr-core` in lane S's proposal, confirmed by the amendment.
2. "Family files" means the reader, Zod writer, TypeScript writer, endpoint and proof files that S's layout gives one construct family.
3. `lib` stays as the public package `@engraph/castr` (entry point, command line, picture, fixtures) and depends on `N`.
4. S delivers the located-rejection type, the no-strings rule and the proof harness (ajv sampling, type checks both ways, break-the-writer control).
5. A's amendment carries SPEC-N-1, N-2, N-4, the check changes listed below, and the Appendix B rows T needs. The first version carries Oak's rows; T1's and T2's come in the second approval (wave A-6).
6. Integration happens on one branch with one integrator. Authors hand over diffs.
7. Estimates rest on writing speed (about 7 seconds per 1,000 tokens) plus test runs. `test:picture` took 77s in CI. They are untimed guesses until the first two units run.

#### Numbers before and after

I computed the picture's cell lists by loading its own row and case modules in memory, with ajv and similar packages stubbed. These are its recorded lists and case counts, not a fresh run.

| Picture column        | Cases   | Right today | Right, not used by Oak | Floor at swap                                                                                | After T2 |
| --------------------- | ------- | ----------- | ---------------------- | -------------------------------------------------------------------------------------------- | -------- |
| Zod, deciding         | 77      | 41          | 18                     | 23                                                                                           | 77       |
| Zod, structure        | 39      | 20          | 16                     | 4                                                                                            | 39       |
| TypeScript, deciding  | 77      | 50          | 27                     | 23                                                                                           | 77       |
| TypeScript, structure | 62      | 3           | 0                      | 24 (3 + Oak's 21)                                                                            | 62       |
| Endpoints, structure  | 94      | 29          | 11                     | 28 (29 − 11 + Oak's 10)                                                                      | 94       |
| Zod, outside a schema | 0 of 56 | none        | none                   | 0 of 56                                                                                      | 56       |
| **Total**             | 349     | **143**     | **72**                 | **at least 102: the 71 right today that Oak uses, and 31 of Oak's that are not right today** | **405**  |

| Instrument                          | Today                                                                              | At the swap                                             | After T                  |
| ----------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------ |
| String counter (lane U rebuilds it) | 614 uses in 95 of 285 files; 550 in 74 after exempt uses                           | 0 outside named grammar parsers and approved exceptions | same 0                   |
| Product lines in `lib/src` (L1)     | 36,284 in 289 files                                                                | old core 0; new total printed                           | printed, no target       |
| Reader inputs (29)                  | 7 right, 7 wrongly read, 11 refused with no kind, 4 undecided (22 November record) | the 7 stay right                                        | 29 right, none undecided |
| `NOT-YET-BUILT` count               | no check exists                                                                    | first value recorded                                    | 0                        |

L1: `cd C/lib && git ls-files src | grep '\.ts$' | grep -v '\.test\.ts$' | grep -v characterisation | xargs cat | wc -l`

#### Fields every sub-plan below shares

- **Not to touch:** anything outside its owned files; always `docs/SPECIFICATION.md`, `pnpm-lock.yaml`, manifests and `.github/` unless owned.
- **Steps:** (1) step back; (2) write the failing test and see it fail for the stated reason; (3) build; (4) pass; (5) step back; (6) break the code on purpose and see the test fail; (7) targeted lint and type-check; (8) step back and hand over the diff.
- **Step-back points:** start, midpoint and handover; also at 20 minutes, a second failed check, or an unowned file needed. One message: cut, cheaper, stop or carry on.
- **Parallel with:** every row of its own wave unless stated.
- **Metric:** named cells move as stated (instrument: the picture), and the string counter for owned files reads 0.
- **Stated apart from the estimate:** hooks, push (four to ten minutes), CI (6m27s on 16 December), review, approval.
- **P(file):** `pnpm --filter @engraph/castr exec vitest run --config vitest.picture.config.ts tests-picture/<file>`, exit 0.
- **F(name):** `V src` and `P proof/cases/<name>` (lane S's forms) both exit 0, with every break-the-writer control caught.

#### What the amendment must name (SPEC-G-3)

SPEC-G-3: "removing or replacing a check amends this document", and the set is "the continuous-integration job list and the scripts it calls".

| Check                                         | Fate                                                                   | Replaced by                                                                                                                                                                                 |
| --------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `test:snapshot` (70 files)                    | Retired                                                                | The same input documents run through ajv sampling and type checks                                                                                                                           |
| `test:transforms` (26 files)                  | Retired; fixtures stay                                                 | SPEC-G-4 proof, boundary check, SPEC-PR-6 check; A1h's clause states what P5g and P5h prove; reading Zod and writing OpenAPI return with lane Z; a repeatable round trip is a later feature |
| `character` (16 files)                        | Kept, rewritten on the new surface                                     | Itself                                                                                                                                                                                      |
| `test:gen` (6 files)                          | Kept, re-pointed                                                       | Itself                                                                                                                                                                                      |
| `test:e2e` (6 files)                          | 3 kept, 3 deleted: `ir-fidelity`, `ir-persistence`, `openapi-fidelity` | Determinism and packaging tests; OpenAPI writing returns with lane Z                                                                                                                        |
| `test`, architecture                          | `ir-completeness` and `layer-boundaries` deleted, `task-graph` kept    | Compiler exhaustiveness; workspace dependency rules                                                                                                                                         |
| `test`, old-core unit tests                   | Deleted with their code                                                | X1's ported inputs                                                                                                                                                                          |
| Picture: "Castr refuses none" of 15 documents | Changed                                                                | Eight examples state 3.0.x and must be refused by version                                                                                                                                   |
| `test:scalar-guard`                           | Deleted; not in CI today                                               | No Scalar dependency remains                                                                                                                                                                |

#### Lane T, the two instruments the swap needs

##### Wave T0: instruments

| ID and outcome                            | Boundary                    | Depends on   | Owns                                                             | Failing test first                             | Done when                                                                                                                                                                                                                                                                                    | Est. | Reviewer |
| ----------------------------------------- | --------------------------- | ------------ | ---------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | -------- |
| **T0.4** The SPEC-PR-6 count              | unbuilt work                | S            | one new check in `N`, its count as a committed file, its CI line | one unbuilt construct, two documents, counts 1 | recomputes the count and compares it with `origin/main`'s file, read with `git show`; prints `no baseline` where `main` has none; never cached; exits 1 when the recomputed count differs from the committed file or exceeds `main`'s; runs the corpora and one case for each construct kind | 14   | test     |
| **T0.5** `tests-picture/no-regression.ts` | old right against new right | U9, U11, F39 | that file                                                        | unit test: one lost row gives exit 1           | reads the 143 cell names from commit `66cf532d`, never from the branch's lists; prints `kept n of 143` ; `--oak` exits 0 only at 71 of 71, from names fixed at that commit, and without it only at 143 of 143. X2.4 and X5.1 run `--oak`                                                     | 8    | test     |

- The picture's seam, its JSON type and its split lists are U9, U7 and U11.
- T0.4 needs full git history; only `secret-scan` and `static-checks` fetch it in `ci.yml`.
- T0.5 is a script, not a test, because it stays short of 143 until T1 ends. It is deleted when T1 ends, not at the swap.

**Step back T0:** "Can the picture judge two generators with today's 143 cells unchanged?" Yes: the swap may be judged. No: X waits, because nothing could then show a regression.

#### Lane X

##### Wave X0: before anything is judged (parallel)

| ID       | Outcome                                                   | Owns                                        | Failing test first                                                                                                                                                                                                                        | Done when                                                                                                                                                                                                             | Est. | Reviewer |
| -------- | --------------------------------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | -------- |
| **X0.1** | No case in the swap's floor needs a construct built later | New cases beside the picture's schema cases | For each of the 102 cells, list every construct in its case, control and comparison documents. Known faults: `format` is tested by `date`, `oneOf` by `multipleOf`, parameter locations by `content`, an exact status by a `4XX` document | A second case, judged the same way, stands for each such row (`format: uri`; overlapping `oneOf` by `maximum`; locations by `schema`); the original stays, named as pending, and must be right before T0.5 is deleted | 18   | test     |
| **X0.2** | The ledger can be run                                     | `core/proof/ledger/`: format and script     | One declaration without a row exits 1                                                                                                                                                                                                     | The script covers every suite of X1.1 to X1.13                                                                                                                                                                        | 12   | test     |

##### Wave X1: every suite disposed, in parallel

- **Port** means the input document and its stated decision move to a fixture directory under `N`, run by the proof harness. Text assertions do not move.
- 45 of 70 snapshot files and 11 of 16 character files state OpenAPI 3.0.x, which the new reader refuses. Restamp an input to 3.1 only where it uses no 3.0-only keyword; otherwise it becomes one refusal case.
- **Not to touch:** the old test files, which X3 deletes.
- **Failing test:** the ported case run with its writer broken.
- **Done:** F(the directory) passes, and one ledger row stands for **every test declaration** (the snapshot files hold 151, the transform files 458): ported, covered (covering test named), deleted (reason), or unbuilt (asserts the located `NOT-YET-BUILT` and names the T unit). A script compares the ledger with the declarations at `66cf532d`; a missing row fails. A ported refusal asserts its case and pointer.
- **Resize after X1.1.** X1.8 to X1.12 hold the most declarations; any over 20 minutes is split by directory.

| ID    | Suite (files)                                                                                                    | Keep                                               | Port                                                                                                                           | Delete                                                                                                   | Owns                                        | Est. | Reviewer     |
| ----- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ---- | ------------ |
| X1.1  | Unit: OpenAPI reader and loader (27)                                                                             | none                                               | boolean, const, integer, object keywords, kept references, path parameters, media types, path templates                        | bundling, upgrade, metadata                                                                              | `N` reader-input fixtures                   | 14   | openapi      |
| X1.2  | Unit: Zod and TypeScript writers, compatibility (16)                                                             | none                                               | status keys, identity, determinism, fail-fast, integers                                                                        | text assertions; `mcp.unit`                                                                              | `N` writer-input fixtures                   | 14   | test         |
| X1.3  | Unit: endpoints, context, rendering (9)                                                                          | none                                               | parameter metadata, endpoint inputs                                                                                            | template and grouping tests                                                                              | `N` endpoint-input fixtures                 | 10   | test         |
| X1.4  | Unit: the rest of shared, CLI, validation, architecture, public API                                              | logger, `task-graph`, type guards still used       | identifier rules, topological order, reference resolution                                                                      | doctor, complexity, JSDoc, drift, MCP, scalar guard, both old architecture tests                         | `N` support tests                           | 12   | architecture |
| X1.5  | Unit: model, Zod and JSON Schema parsers, OpenAPI, JSON Schema and Markdown writers, conversion, MCP, `ast` (62) | the Zod fixtures with their sample values, as data | none; the Zod inputs are read again in lane Z, the JSON Schema ones when C-2 starts                                            | all the tests                                                                                            | nothing; a list only                        | 6    | assumptions  |
| X1.6  | Character A: generation, options, dependencies, programmatic, edge cases, real-world (8)                         | none                                               | all but options                                                                                                                | options N-4 drops                                                                                        | `N` character-A fixtures                    | 12   | test         |
| X1.7  | Character B: CLI, errors, formats, pipeline, validation, regression, bundled, JSON Schema (8)                    | none                                               | CLI, errors, formats, validation                                                                                               | loader parity, JSON Schema conversion                                                                    | `N` character-B fixtures                    | 12   | test         |
| X1.8  | Snapshot A: edge cases, naming, options (32)                                                                     | none                                               | inputs                                                                                                                         | text, grouping                                                                                           | `N` snapshot-A fixtures                     | 14   | test         |
| X1.9  | Snapshot B: schemas, spec compliance (22)                                                                        | none                                               | inputs                                                                                                                         | text, complexity                                                                                         | `N` snapshot-B fixtures                     | 12   | test         |
| X1.10 | Snapshot C: endpoints, integration, `ir`, utilities (16)                                                         | none                                               | circular references, parameters                                                                                                | `ir` text, utilities                                                                                     | `N` snapshot-C fixtures                     | 12   | test         |
| X1.11 | Gen (6)                                                                                                          | all                                                | none                                                                                                                           | none                                                                                                     | `lib/tests-generated/test-utils.ts`         | 8    | test         |
| X1.12 | Transforms (26)                                                                                                  | fixtures, corpus                                   | version cases, field coverage, additional operations, path templates, the five cases of `security-formula.integration.test.ts` | round trips, doctor, Scalar behaviour, Zod-only formats, four parity files over checked-in generated Zod | `N` transform-input fixtures                | 14   | test         |
| X1.13 | E2E (6)                                                                                                          | local-user, logger, packaging                      | none                                                                                                                           | three named above                                                                                        | `lib/tests-e2e/packaging-integrity.test.ts` | 6    | release      |

- **X1.5 count:** model 11, Zod 18, JSON Schema parser 4, writers 13, conversion 4, MCP 10, `ast` 2.
- **X1.11 and X1.13:** prepared here, landed with X2, because they change what the public entry must hold.
- **X1.12:** the parity files read `normalized/*/zod.js`, "a fixture that certifies an older generator" (SPEC-G-7).

**Step back X1:** "Which old test proves a behaviour that nothing in the new core proves?" None: assemble. Some: add a case, or put the behaviour to the owner as a removal.

##### Waves X2 and X3: the switch and the deletion

Authored in parallel as separate diffs, then applied as **one commit**. Once the entry points move, `knip` refuses old exports nothing uses, so neither half passes the hooks alone.

| ID and outcome                               | Owns                                                                                                                                                                     | Failing test first                          | Done when                                                                                                                                           | Est. | Reviewer     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------------ |
| **X2.1** Public entry on the new core        | `lib/src/index.ts`, `lib/src/public-api-preservation.test.ts`                                                                                                            | exports equal the approved N-4 list exactly | that test passes                                                                                                                                    | 8    | architecture |
| **X2.2** Thin command line                   | `lib/src/cli/`                                                                                                                                                           | the local-user workflow runs on the new CLI | it passes; every dropped flag is refused, none ignored                                                                                              | 12   | code         |
| **X2.3** Package shape                       | `lib/package.json` fields but dependencies, `lib/tsup.config.ts`, `lib/knip.ts`, `lib/.dependency-cruiser.cjs`, `lib/eslint.config.ts`                                   | packaging test expects `.` and `./cli` only | `pnpm packaging:check` exits 0                                                                                                                      | 10   | config       |
| **X2.4** Picture judges the new core         | `new-generator.ts` becomes the only one, `cases/right/new/*`, `documents.gen.test.ts`, `reader-cases.gen.test.ts`; deletes `today-generator.ts` and `cases/right/today/` | lists must equal what the new core does     | `P()` passes; T0.5 keeps all 71 cells Oak uses; at least 102 right; Oak's 74 rows right; `pnpm --filter @engraph/castr-core count:strings` prints 0 | 14   | test         |
| **X3.1** MCP and Markdown                    | `context/mcp`, `writers/markdown`, the MCP files in `validation/` and `writers/typescript/`                                                                              | the deletion check below                    | same                                                                                                                                                | 6    | mcp          |
| **X3.2** Zod reader                          | `parsers/zod`, `schema-processing/ast`, and the test that reads `lib/tests-fixtures/zod-parser`; the fixtures and their sample values stay as data                       | same                                        | same                                                                                                                                                | 5    | zod          |
| **X3.3** JSON Schema and conversion          | `parsers/json-schema`, `writers/json-schema`, `conversion`                                                                                                               | same                                        | same                                                                                                                                                | 5    | json-schema  |
| **X3.4** Old model and OpenAPI reader        | `ir`, `parsers/openapi`, `compatibility`                                                                                                                                 | same                                        | same                                                                                                                                                | 6    | architecture |
| **X3.5** Old writers and rendering           | the rest of `writers`, `context`, `endpoints`, `rendering`, the barrels                                                                                                  | same                                        | same                                                                                                                                                | 6    | code         |
| **X3.6** Shared, doctor, loader              | `shared`, the rest of `validation`, `architecture`, `test-helpers`; three scripts in `lib/scripts`                                                                       | same                                        | same                                                                                                                                                | 8    | code         |
| **X3.7** Retired suites                      | `tests-snapshot`, `tests-transforms` tests, `normalized/`, old `characterisation`, three e2e files, their vitest configs, `turbo.json`, root `package.json`, `ci.yml`    | the kept CI suites must each have a script  | every turbo task CI calls exists in a workspace                                                                                                     | 12   | config       |
| **X3.8** Dead dependencies, **last, serial** | dependency blocks, lockfile, `pnpm-workspace.yaml` overrides                                                                                                             | `pnpm knip` names the unused ones           | knip 0; `pnpm audit` 0; frozen install passes                                                                                                       | 12   | config       |

- **Deletion check:** `git grep` for the directory's path finds no importer outside the X3 list. Run it before and after.
- **X3.6:** the scripts are `generate-normalized-fixtures.ts`, `profile-doctor-runtime.mts` and `update-snapshots.sh`. Keep whatever X1.4 kept.
- **X3.7 trap:** turbo skips a missing script silently, and CI fails any workspace with no coverage report.
- **X3.8, goes:** `@modelcontextprotocol/sdk`, four `@scalar/*`, `lodash-es` and its types, `ts-pattern`, `ajv-draft-04`, `fast-glob`. It lands in the same commit as X2 and X3, or `knip` refuses the leftovers.
- **X3.8, stays for the picture:** `ts-morph`, ajv and `type-fest` become development dependencies.
- **X3.8, overrides:** remove a floor only after its parent has gone from the lockfile. Keep the TypeScript 6 cap.

**`./parsers/zod`:** removed. Neither `@engraph/castr` nor that path appears in OCE's JSON, TypeScript or lockfile at `92c558e84`. It returns with lane Z, at a surface N-4 names.

**Step back X2 and X3:** "Is anything still reachable that the specification says is gone, or gone that a consumer needs?" Nothing: start X4. Something: fix it in this landing, never by a bridge.

##### Wave X4: words made true, in the same landing

**Failing test for each:** the named commands or searches fail on today's text. **Done:** the search is empty, and `pnpm markdownlint-check:root` and `pnpm repo-validators:check` exit 0.

| ID    | Owns                                                                                                                                                    | Change                                                                                                                                                                                                             | Est. | Reviewer   |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---- | ---------- |
| X4.1  | `README.md`, `lib/README.md`, `CONTRIBUTING.md`                                                                                                         | State what holds. Say the capability is **not advertised** until T5. Name the input and output that went                                                                                                           | 8    | onboarding |
| X4.2  | `docs/API-REFERENCE.md`, `EXAMPLES.md`, `USAGE.md`, `OPENAPI-FETCH-INTEGRATION.md`                                                                      | Rewrite from the new surface; run every command shown                                                                                                                                                              | 14   | docs-adr   |
| X4.3  | `docs/MCP_INTEGRATION_GUIDE.md`, `DEFAULT-RESPONSE-BEHAVIOR.md`, `MIGRATION.md`, `openapi-version-differences.md`, `docs/architecture/`, `docs/guides/` | Delete what describes deleted code; keep the capability matrix if still true                                                                                                                                       | 8    | docs-adr   |
| X4.4a | ADR 005, 014, 015, 017 to 020, 023, 024, 027 to 030                                                                                                     | Mark superseded, naming the clause                                                                                                                                                                                 | 12   | docs-adr   |
| X4.4b | ADR 031 to 035, 039, 041, 042, 044 to 048, 050; the copies in `.agent/directives/`; ADR `README`, `SUMMARY`                                             | Same; correct 026 to name SPEC-AR-3                                                                                                                                                                                | 12   | docs-adr   |
| X4.5  | `principles.md`, `requirements.md`, `testing-strategy.md`, `DEFINITION_OF_DONE.md`, `AGENT.md`, `VISION.md`, `IDENTITY.md`                              | Remove contradictions and retired commands. The round-trip rule in `principles.md` is kept, pointed at A1h's clause. **Each shown to the owner before merge** (course: "each shown to the owner before it merges") | 14   | docs-adr   |
| X4.6  | `docs/THIRD_PARTY_NOTICES.md`, `ATTRIBUTION.md`, `.prettierignore`, `.gitattributes`                                                                    | After EC-6, with `main` merged in: drop entries for deleted fixtures                                                                                                                                               | 5    | config     |

I chose the ADR list from titles and status lines only. Read each before marking it.

**Step back X4:** "Does any live document claim something a command disproves?" No: start X5. Yes: correct it now.

##### Wave X5: landing, serial

| ID and outcome                                   | Boundary                | Failing test first                                          | Done when                                                                                                                                                                                            | Est.             | Reviewer                 |
| ------------------------------------------------ | ----------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------ |
| **X5.0** Oak's document is the one published now | SPEC-C-1's version rule | the published v1 differs from the pin, if it does           | fetched, compared, re-pinned where it differs, then F33 to F36 rerun. Repeated before M3                                                                                                             | 10               | code                     |
| **X5.1** Proof on the assembled branch           | evidence                | none: runs the gates                                        | `pnpm check:ci` exits 0; counter 0; `NOT-YET-BUILT` printed; SPEC-G-4 and the boundary check pass on Oak; T0.5 keeps the 71; every workspace's vitest coverage thresholds hold, and none was lowered | 10 plus the gate | architecture, test, code |
| **X5.2** Rollback rehearsed                      | reversal                | `git revert -m 1` of a trial merge, in a throwaway worktree | `pnpm check:ci` exits 0 on the reverted tree                                                                                                                                                         | 8 plus the gate  | release                  |
| **X5.3** Merged                                  | landing                 | none                                                        | `quality-gates` green, threads resolved, merge commit on `main`                                                                                                                                      | 5 plus CI        | release                  |

**Rollback:**

- Merge with a merge commit, so one `git revert -m 1 <merge>` restores code, tests, manifests and lockfile together.
- The specification must **not** be in this pull request. SPEC-CC-3 fails when the text does not match the latest approved record, so a revert that took it back would be refused. The amendment merges first, alone.
- The revert restores the old dependencies. Check alerts first, because an open alert holds merges.
- **Reviewed in pieces, landed once.** Waves of S, F, R2's requests and X1 are reviewed as pull requests into the integration branch, whose own draft to `main` stays open so CI runs; X5.3 then reviews only the switch and the deletions. The integrator merges `main` in at each wave and before X5.1: CI does not run on a branch in conflict, and the ruleset wants the head current.
- Clean rollback ends when the first T unit merges; after that, fix forward. OCE does not consume Castr until lane O, so no user is exposed.

**Step back X5:** "Is Oak's v1 wholly right, on evidence from outside Castr, with none of the 71 cells Oak uses lost?" Yes: open R3 and lane T. No: do not merge.

#### Lane T, after the swap

**Defaults for T2:**

- Each unit owns its family files plus `cases/right/new/<family>.ts`, and the X1 cases that name it: it turns each located `NOT-YET-BUILT` into a decision or boundary proof, and never deletes one. This holds for T1 too.
- **Failing test:** its cells read `NOT-YET-BUILT`.
- **Done:** F(family) and `P()` pass, its cells are right in every column, and the count falls by its constructs.
- The integrator lands a wave as small pull requests in turn.

##### Wave T1: what is right today and Oak does not use (first after the swap)

- 72 of the 143 cells right today use constructs Oak's v1 never uses. They read `NOT-YET-BUILT` from the swap until this wave ends. No ruling asks for them at the swap, OCE does not consume Castr by then, and all must be back before the move (SPEC-PR-6).
- Each depends on X and A6i, and owns its family files plus `cases/right/new/<family>.ts`.
- **One chain for each shared file, across T1 and T2; chains run in parallel:**

| File                                  | Order                                                         |
| ------------------------------------- | ------------------------------------------------------------- |
| Strings                               | T1.2, T1.3a, T1.3b, T2.14a, T2.14b, T2.15a, T2.15b            |
| Numbers and values                    | T1.1, T2.16                                                   |
| Objects                               | T1.5, T1.6, T2.7, T2.8                                        |
| Arrays                                | T1.4, T2.6, T2.9                                              |
| References and resources              | T1.15, T2.12, T2.13                                           |
| Annotations                           | T1.9, T1.10, T2.17, T2.18, T2.19                              |
| Parameters, responses and headers     | T2.21, T2.22, T2.25                                           |
| Path items, operations and components | T1.11, T1.12, T1.16, T2.26, T2.27, T2.28                      |
| Bodies and media                      | T1.13, T2.23, T2.24                                           |
| Its own file each                     | T1.7, T1.8, T1.14, T1.17, T2.10, T2.11, T2.20, T2.29 to T2.32 |

- **Failing test:** the family's picture cases read `NOT-YET-BUILT` under the new core.
- **Done:** F(family) passes, and T0.5 lists none of its cells as lost.
- T1.11 adds only what F10 leaves out, T1.16 only what F23 leaves out, T1.17 only what F09 leaves out. S09's parser reads YAML, so T1.14 adds only the aliases and size limits.

| ID    | Construct                                                                             | Cells kept                      | Est. | Reviewer    |
| ----- | ------------------------------------------------------------------------------------- | ------------------------------- | ---- | ----------- |
| T1.1  | `multipleOf`, `minimum`, both exclusive bounds, `integer`, `int32`, `float`, `double` | 15                              | 14   | type        |
| T1.2  | `minLength`, `maxLength`, `pattern`                                                   | 5                               | 10   | zod         |
| T1.3a | Date and time formats: `date-time`, `date`, `time`, `duration`                        | 5                               | 10   | zod         |
| T1.3b | `email`, `hostname`, `ipv4`, `ipv6`, `uuid`                                           | 8                               | 10   | zod         |
| T1.4  | `maxItems`, `uniqueItems` (equality by value)                                         | 3                               | 10   | json-schema |
| T1.5  | `dependentRequired`, `dependentSchemas`                                               | 3                               | 12   | json-schema |
| T1.6  | `unevaluatedProperties`                                                               | 1                               | 14   | json-schema |
| T1.7  | `allOf`                                                                               | 1                               | 14   | json-schema |
| T1.8  | `true` and `false` as schemas                                                         | 4                               | 6    | json-schema |
| T1.9  | `examples`, `externalDocs`, `x-` on an OpenAPI keyword                                | 5                               | 8    | openapi     |
| T1.10 | `xml`, as known fields and not a copied object                                        | 11                              | 8    | openapi     |
| T1.11 | `put`, `delete`, `options`, `head`, `patch`, `trace`                                  | 6                               | 8    | openapi     |
| T1.12 | 3.2 `query`, `additionalOperations`, `in: querystring`                                | 3                               | 12   | openapi     |
| T1.13 | Request-body `description` (F16 reads path-item `parameters`)                         | 2                               | 6    | openapi     |
| T1.14 | YAML text input                                                                       | 1 reader case, 6 examples       | 14   | security    |
| T1.15 | Parameter by component reference; `default` response                                  | tictactoe (both), awkward names | 12   | openapi     |
| T1.16 | `webhooks`; an operation with no `responses`                                          | webhook and non-oauth examples  | 12   | openapi     |
| T1.17 | API key, OAuth and bearer schemes                                                     | multi-auth, tictactoe           | 10   | openapi     |

- **T1.1:** the owner accepted writing integers as `number` with a safe-integer check, not `bigint`.
- **T1.6 and T1.7:** use the approved by-value closure. If that amendment is not approved, stop.
- **T1.14:** aliases and size limits are the security reviewer's question.
- **T1.15 and T1.16:** Appendix B.4 leaves these constructs in no row, so they need approved rows first.

**Step back T1:** "Does T0.5 print 143 of 143, and do the six 3.1 and 3.2 examples convert?" Yes: delete T0.5. No: name each lost cell, then build it, or ask the owner. Never shorten the list.

##### Wave T2a: cases first

| ID   | Writes the missing Zod cases for                                                                                                                                                                                 | Rows         | Owns                            | Est. | Reviewer    |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------- | ---- | ----------- |
| T2.0 | nothing missing: structure cases read their value at the address Appendix B.4 or SPEC-N-4 fixes, not anywhere in the output. Breaks: move a value to another operation; move a description to a sibling property | 39 + 62 + 94 | the structure judge in `cases/` | 15   | test        |
| T2.1 | paths, path items, operations, callbacks                                                                                                                                                                         | 19           | new case file                   | 12   | test        |
| T2.2 | parameters and headers                                                                                                                                                                                           | 13           | new case file                   | 10   | test        |
| T2.3 | bodies, media types, responses                                                                                                                                                                                   | 10           | new case file                   | 10   | test        |
| T2.4 | document root, components, references                                                                                                                                                                            | 14           | new case file                   | 10   | test        |
| T2.5 | a second judge for `idn-email`, `idn-hostname`, `iri`, `iri-reference` and number formats, which ajv does not decide                                                                                             | 7            | `cases/reference.ts`            | 14   | json-schema |

**Failing test:** `coverage.e2e.test.ts` expects 56 unexercised rows; change it to 0.

**Step back T2a:** "Does every row have a case that can fail?" Yes: start T2b. No: name the row and why no case isolates it.

##### Wave T2b: schema constructs (by the chains in T1)

| ID     | Construct                                                                 | Est. | Reviewer    |
| ------ | ------------------------------------------------------------------------- | ---- | ----------- |
| T2.6   | `contains`, `minContains`, `maxContains`                                  | 10   | json-schema |
| T2.7   | `minProperties`, `maxProperties`, deciding `propertyNames`                | 10   | json-schema |
| T2.8   | `patternProperties`; `additionalProperties: S` beside named properties    | 14   | json-schema |
| T2.9   | `prefixItems`, `unevaluatedItems`                                         | 14   | json-schema |
| T2.10  | `if`, `then`, `else`                                                      | 12   | json-schema |
| T2.11  | `not`                                                                     | 10   | json-schema |
| T2.12  | `$id`, `$anchor`, `$defs`                                                 | 14   | json-schema |
| T2.13  | `$dynamicRef`, `$dynamicAnchor` (after T2.12, serial)                     | 14   | json-schema |
| T2.14a | `json-pointer`, `relative-json-pointer`                                   | 8    | zod         |
| T2.14b | `uri-template`, `regex`                                                   | 12   | zod         |
| T2.15a | `uri-reference`, `iri`, `iri-reference`                                   | 12   | zod         |
| T2.15b | `idn-email`, `idn-hostname`                                               | 12   | zod         |
| T2.16  | `int64`; object and array members of `const` and `enum`                   | 12   | type        |
| T2.17  | `$comment`, `deprecated`, `readOnly`, `writeOnly`, `password`             | 8    | openapi     |
| T2.18  | unknown `format`, unknown keyword, `x-` on a schema: carried and reported | 8    | openapi     |
| T2.19  | `contentEncoding`, `contentMediaType`, `contentSchema`                    | 8    | json-schema |
| T2.20  | `discriminator` with both mappings                                        | 14   | openapi     |

**Step back T2b:** "Did any construct need a change to the model?" No: continue. Yes: stop that unit and draft an amendment; section 12 forbids code that assumes an answer.

##### Wave T2c: document constructs (by the chains in T1, beside T2b)

| ID    | Construct                                                                                | Est. | Reviewer |
| ----- | ---------------------------------------------------------------------------------------- | ---- | -------- |
| T2.21 | `header` and `cookie` parameters; `content` on parameters and headers; header `required` | 12   | openapi  |
| T2.22 | `style`, `explode`, `allowReserved`, `allowEmptyValue`, `deprecated` on parameters       | 14   | openapi  |
| T2.23 | Encoding Object and media-type `encoding`                                                | 14   | openapi  |
| T2.24 | `itemSchema`, `itemEncoding`, `prefixEncoding`                                           | 12   | openapi  |
| T2.25 | status ranges; response `summary`; header `deprecated` and `explode`                     | 10   | openapi  |
| T2.26 | components: responses, request bodies, headers, media types                              | 14   | openapi  |
| T2.27 | component path items; path-item `$ref`, `summary`, `description`                         | 12   | openapi  |
| T2.28 | callbacks, links, operation `deprecated`                                                 | 12   | openapi  |
| T2.29 | reference `summary` and `description`                                                    | 6    | openapi  |
| T2.30 | `$self` and base addresses                                                               | 12   | openapi  |
| T2.31 | documents a reference names, by file                                                     | 14   | security |
| T2.32 | documents a reference names, by URL (after T2.31, serial)                                | 14   | security |

**Step back T2c:** "Is the `NOT-YET-BUILT` count 0 on every case?" Yes: T4 may start. No: list the constructs left; each is a unit.

##### Wave T3: the reader's refusals (parallel with T2b and T2c)

T3.1 to T3.3 build judges outside Castr and wait for nothing but U9. T3.6 to T3.8 finish the reader. Cases 1 to 3 are built by S09, S20 and F11, and rules 1 to 5 by F28; T3.1 and T3.3 check them. **Failing test:** an input whose decided case the reader does not name.

| ID    | Outcome                                                                                                                                                                                                     | Waits for          | Owns                                   | Est. | Reviewer    |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | -------------------------------------- | ---- | ----------- |
| T3.1  | Judge: each Schema Object against its dialect's meta-schema; nested `$schema`                                                                                                                               | U9                 | `refusals/reader-cases.ts`, `judge.ts` | 14   | json-schema |
| T3.2  | Judge: a reference with no target                                                                                                                                                                           | U9                 | new file in `refusals/`                | 14   | openapi     |
| T3.3  | Judge: the rules of SPEC-FV-2, seven and the second version's new one                                                                                                                                       | U9                 | new file in `refusals/`                | 14   | openapi     |
| T3.6  | Reader: case 4, every failure located                                                                                                                                                                       | T3.1               | reader validity file                   | 14   | json-schema |
| T3.7  | Reader: case 5                                                                                                                                                                                              | T3.2, T2.31        | reader reference file                  | 10   | openapi     |
| T3.8  | Reader: FV-2 rules 6 and 7, and the second version's new one (F28 builds 1 to 5)                                                                                                                            | T3.3               | reader rules file A                    | 12   | openapi     |
| T3.10 | T0.4's count is checked by judges outside Castr: it fails where the reader gives `NOT-READ` and no case holds, gives none where one holds, or names a different case. Planted fault: `not` refused that way | T0.4, T3.1 to T3.3 | T0.4's check                           | 12   | test        |

**Step back T3:** "Does the reader name the same case as the outside judges on every input, and refuse nothing else?" Yes: T4. No: check the judge against the specification text before changing the reader.

##### Wave T-EC: the library (landed 19 December 2026 by #217; its first reader is T4.1)

The owner, 19 December 2026, 08:09:13 UTC: "Agreed on bringing in the additional validation specs now and in parallel".

Course and library plan: "Nothing in the course gates this plan, and the plan touches no writer code".

| ID        | Outcome                              | Owns                                                                                   | Failing test first                                       | Done when                                          | Est. | Reviewer         |
| --------- | ------------------------------------ | -------------------------------------------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------- | ---- | ---------------- |
| **EC-1a** | Record shape for many sources        | `agent-tools/src/validators/corpus-provenance/`, the Oak `provenance.json`             | a `repository` source; a path that climbs out is refused | the validator's unit tests pass                    | 14   | security, test   |
| **EC-1b** | openapi-typescript pinned (14 files) | `library/openapi-typescript/`, `.prettierignore`, `.gitattributes`, both notices files | the validator refuses an unpinned file                   | V exits 0; summary counts 9 documents, 5 fragments | 10   | config, docs-adr |
| **EC-2**  | hey-api 3.0 and 3.1 (174 files)      | `library/hey-api/`                                                                     | same                                                     | V exits 0                                          | 14   | docs-adr         |
| **EC-3**  | readmeio, JSON only                  | `library/readmeio/`                                                                    | same                                                     | V exits 0                                          | 12   | docs-adr         |
| **EC-6**  | learn.openapis.org 3.2 (2 files)     | `library/learn-openapis/`                                                              | same                                                     | V exits 0                                          | 6    | docs-adr         |

- V: `pnpm --filter @engraph/agent-tools validate-corpus-provenance`. `library/` is `lib/tests-transforms/__fixtures__/library/`.
- EC-1a, then EC-1b, then the other three in parallel. Those three all need the two notices files, so authors hand over that text and the integrator applies it, landing them in turn.
- Run the command in `lib/tests-transforms/__fixtures__/library/README.md`, "Adding a source", over each source directory before staging.

**Step back EC:** "Are three OpenAPI minors present from at least three sources, each with a licence?" Yes: stop adding. No: name the gap.

##### Waves T4 and T5

| ID       | Outcome                                                                                        | Waits for       | Owns                                                | Done when                                                                                                       | Est.            | Reviewer    |
| -------- | ---------------------------------------------------------------------------------------------- | --------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------- | ----------- |
| **T4.1** | Every library document run                                                                     | T2, T3, EC      | new `documents/library.gen.test.ts`, `documents.ts` | each document reads converted and agreeing with the judge, or refused under the case the judges name; 0 crashed | 14 plus the run | test        |
| **T4.n** | A placeholder, not a sub-plan: one is written for each cause T4.1 finds, each under 20 minutes | T4.1            | that family's files                                 | its documents turn right                                                                                        | written then    | by family   |
| **T5.1** | Every picture row has an Appendix B row                                                        | T2              | new check in `tests-picture/rows/`                  | prints `0 rows without a class`                                                                                 | 10              | assumptions |
| **T5.2** | README capability table generated from the checks                                              | T4, T5.1, T3.10 | `README.md`, its generator                          | `NOT-YET-BUILT: 0`; the table says advertised                                                                   | 10              | release     |

**Failing test of T5.1 and T5.2:** the metric's check, run today, does not give its target.

**Failing test of T4.1:** the metric's check, run today, does not give its target.

- 3.0.x library documents must be refused by version.
- T4.1 commits no list of failures. Each finding lands with its cure.

**Step back T4 and T5:** "Could Oak add any valid field type tomorrow without Castr being reworked?" Yes: MOVE's hold is met from T's side. No: name the construct.

#### Lane Z: Reading Zod, writing OpenAPI

**Outcome:** a Zod 4 module goes in and a valid OpenAPI 3.2.1 document comes out. Every construct is read or refused by name and place. The result is judged by Zod itself, ajv and the OpenAPI Initiative's schema, never by Castr. It is the Zod to OpenAPI pair of SPEC-C-2, brought forward.

**Owner's words, 19 December 2026:** "Agreed on moving Zod -> OpenAPI up into the current high-level plan and creating subplans for it". Sub-plans: "small, strict, under twenty minutes, complete, comprehensive, strict and measurable acceptance". "Agreed in dropping typescript as an input". "Generally please remain strict, no string manipulation for compilation-decompilation".

**Outside lane Z:** the round-trip cycle (a later feature without sub-plans), JSON Schema input, TypeScript input, writing Zod, live schema objects with no module behind them.

##### Where it sits

| Part                               | When                                          | Why then                                                                                                                                    |
| ---------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Z0 instruments                     | Now, beside lane P, on the prototype's branch | Assumes no unapproved answer: facts about Zod, judges and fixtures                                                                          |
| ZA clauses                         | Now, after Z0                                 | They are a version of the specification of their own. If they are ready when A6f starts, they go in that version and Z-A1 to Z-A4 fall away |
| Z1, Z2, Z4, Z5, Z6                 | Step 6, after X5.3 and the approval of ZA     | SPEC-N-3 is open, so no reader code may assume its answer before approval                                                                   |
| Z3 OpenAPI writer, as product code | After X5.3 and the approval of ZA             | ZA6 decides its rows. Before that only the prototype is extended (Z49)                                                                      |

- **Nothing waits for lane Z**: not X, R, T or M. If it is unfinished when M starts, it goes on in OCE.
- **Lane Z has its own branch, and lands whole at Z97.** Its stubs would otherwise raise the `NOT-YET-BUILT` count on `main` (SPEC-PR-6). The branch takes `main` in at each step back.
- Lane Z waits for T in Z72, Z73 and Z93 only, for the constructs named there.

**What each specification version must carry**

| Version          | Needed                                                                                                                                                                                                                                                                                                                                |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **0.12.0**       | Nothing about reading Zod. Two things it must not close off: directories `zod-reader` and `openapi` in the seams (A1c), and endpoint data as one public type that can be given as well as written (A1d, A1e)                                                                                                                          |
| **Lane Z's own** | SPEC-N-3 closed; SPEC-FV-3 (new): when the Zod reader gives `NOT-READ`; SPEC-AR-3: `grammar/regexp` as a named parser; SPEC-AR-6: the trust in a loaded module; SPEC-C-2: unit map, naming, corpus; SPEC-P-2 and Appendix A: messages, `.brand`, `.prefault`; SPEC-G-4: which side OpenAPI states; Appendix B rows for Zod to OpenAPI |

##### What the experiments settled

Run on 19 December 2026 with Zod 4.6.7 (installed), 4.5.0 and 4.5.4. The experiment files named here are held by the Coordinator, supplied in the unit's brief.

**Technique for SPEC-N-3: audit the source with the type checker, then load the module in a child process, then read the runtime definition (`_zod.def`).** No text is read.

| Question                                                | Finding                                                                                                                                                                                                                                                                                                                                                                | File                 |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Does `_zod.def` hold each kind with its arguments?      | Yes, for every construct tried. The same in 4.5.0, 4.5.4 and 4.6.7, but for the patterns of `email`, `base64` and `emoji`, and the class of `z.instanceof`                                                                                                                                                                                                             | `a.mts`              |
| Is `_zod.bag` safe?                                     | **No.** 4.5 fills it with bounds and patterns, and 4.6.7 leaves it empty. Never read it                                                                                                                                                                                                                                                                                | `a.mts`              |
| How is a kind told from its neighbour?                  | By `_zod.traits`, not by `def.type`: `.optional` and `.exactOptional` share a type. `xor` and `discriminatedUnion` both say `inclusive: false`                                                                                                                                                                                                                         | `b.mts`              |
| When may a key be absent?                               | When `_zod.optin` is not `undefined`. It is `'defaulted'` under a default, and passes through `.nullable()` and `.readonly()`. The trial's first reader tested `'optional'` alone and was wrong on 13 decisions                                                                                                                                                        | `opt.mts`            |
| Names and references                                    | Object identity holds through `.optional`, `.extend`, `.partial`, `.array` and getters. `.describe()` makes a new instance with the **same `def` object** and a `parent`: a use with words of its own. `.min()` makes a new `def`: a new shape                                                                                                                         | `b.mts`, `last.mts`  |
| Recursion                                               | Getters and `z.lazy` return the same instance. A `lazy` that makes a new schema at each call unfolds for ever (stopped at 2,000), so the reader needs a limit. The limit must count **nodes**: two getters a level give 524,287 nodes at depth 18, and 19 shared unnamed schemas give 20 MB                                                                            | `b.mts`, `id.mts`    |
| Annotations                                             | In `globalRegistry`, shared between Zod copies. Two schemas with one `id` are accepted silently. `.meta({id})` on a named schema is a clone with a name of its own, not a use of the first                                                                                                                                                                             | `b.mts`, `id.mts`    |
| Lengths                                                 | Code points, like JSON Schema, in all three versions                                                                                                                                                                                                                                                                                                                   | `units.mts`          |
| Does the pattern say all a format tests?                | **Not always.** In 4.6.7 `base64` and `base64url` refuse strings their pattern accepts. `url` and `jwt` have no pattern; `ipv6`, `cidrv6`, `credit_card` and `iban` run code too                                                                                                                                                                                       | `z2.mts`, `fx.mts`   |
| Can a pattern move as its text?                         | **No.** JSON Schema reads a pattern as under `u`. `/^a$/i`, `m` and `s` change meaning, `/^a\-b$/` and `/[\w-.]/` are invalid there, and `.` without `u` counts code units. Parsed and printed again from the tree, 823 of 863 patterns (Zod's, OCE's, hard cases) gave 0 disagreements in 526,720 decisions; 40 were refused. Moved as text, 21 were wrong or invalid | `rx.mts`, `rt.mts`   |
| Can a record have a finite key set that is not an enum? | Yes: a union of literals, `.readonly()` and `lazy`. `keyType._zod.values` holds the set, but is empty for a `lazy`, which must be opened first. With an optional or default value, a key may be absent                                                                                                                                                                 | `vals.mts`, `rt.mts` |
| Can a module be loaded safely?                          | No: it may write files, exit 0 before it answers, hang, or patch `Array.prototype`. Plain Node refuses a TypeScript `enum`, and loads 23 of OCE's 66 files; `tsx` 4.23.13 loads all 66                                                                                                                                                                                 | `ld/`, `census.mts`  |
| Is `zod/mini` the same?                                 | The same `def` and core traits, with its own class names. It sets defaults by a function, `z._default(schema, value)`                                                                                                                                                                                                                                                  | `vals.mts`           |
| Do JSON Schema's formats agree with Zod's?              | `time` disagrees on ordinary values: Zod takes `12:00:00`, the format requires an offset. `date-time`, `duration` and `uuid` differ at edges                                                                                                                                                                                                                           | `f.mts`              |

**What a runtime read cannot see**

| Construct                                                          | Runtime                                               | Checker                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------ | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.default(value)` or `.default(() => value)`; same for `.prefault` | Identical, and reading it calls the author's function | Can **prove** one form safe: literal data at a call that resolves to Zod's own `.default`. It cannot find every unsafe one (an `any` receiver, `.call`, `Reflect.apply`, `new ZodDefault`), so every other route is refused. Tried: 20 hostile forms refused, 4 ordinary ones accepted (`routes.mts`) |
| `.brand()`                                                         | Returns the **same instance**: nothing to see         | Sees the call, and `$ZodBranded` in the type                                                                                                                                                                                                                                                          |
| A message or a message function                                    | Both are a function                                   | Tells them apart                                                                                                                                                                                                                                                                                      |
| A check's own `when`                                               | Zod sets a `when` on every check                      | Sees it in the arguments                                                                                                                                                                                                                                                                              |
| A replaced `_zod.run` or `_zod.parse` on one instance              | The same definition and traits                        | Not looked for: limit stated in the report. A class made by `$constructor` has a trait of its own, and is refused                                                                                                                                                                                     |
| Any of these inside a dependency with only a `.d.ts`               | Nothing                                               | Cannot see the call. The reader must refuse                                                                                                                                                                                                                                                           |
| A custom registry                                                  | Not reachable from the schema                         | Not looked for: limit stated in the report                                                                                                                                                                                                                                                            |

Refinements, transforms, coercion, `.catch`, `.trim()` and pipes **are** visible, and refused.

**Feasibility.** A 60-line throwaway reader, judged by the source schema's own `safeParse` against ajv:

| Input                                                | Result                                                                                                                                                                    |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 30 schemas written for the trial                     | 0 disagreements in 1,392 decisions; valid under the Initiative's 3.2 schema                                                                                               |
| Castr's 11 hand-written fixture modules, 111 schemas | 71 disagreements in 31,003 decisions, all in `base64`, `base64url`, `uuidv4`, `uuidv7`, where it wrote too little. 8 refused: 6 intersections of closed objects, 2 bigint |
| OCE's 66 files named `*schema*`                      | All load with `tsx`. 198 of 226 schemas read; the rest refused for pipes and custom checks. This run had no audit                                                         |

**What today's reader accepts and the new one would not**

- **Accepted and silently lost today (run):** `.refine`, `.superRefine`, `.transform`, `.pipe`, `.catch`, `.trim`, `.toLowerCase`, `.lowercase`, `.brand`, `.prefault`, a function default, `.min(N)` with a named constant, `/a/i` without its flag, the protocol option of `z.url`. `startsWith("a.b")` becomes `^a.b`, unescaped. Lane Z reads each properly or refuses it.
- **Really given up:** `z.bigint()` and `z.int64()` (SPEC-P-5 refuses them); source given as text; constants that are not exported; `defineEndpoint` calls in source; a default that is computed.
- **Gained:** `z.object()`, records, `.extend`, `.pick`, `.partial`, imported schemas, schemas made by helpers.

##### What the input is, when Zod is all there is

Zod holds schemas only, and OpenAPI requires `info.title` and `info.version`. A document with `components` and no `paths` is valid. So the input has three parts:

1. **A Zod module**, by path. It becomes `components.schemas` (SPEC-C-2: "Each pair states its unit map").
2. **Document content**, given as data. `info` is required; leaving it out is a located refusal, because "names are never invented". Servers, tags, security and the rest are optional (§3: document content "is meaning, carried by the model and written back by the OpenAPI writer").
3. **Endpoints**, optional, given as data in the same type as the endpoint definitions F27 writes. Each slot names a schema by its address in the module.

Nothing is read from comments, variable names or `defineEndpoint` source.

##### Conventions

Those of lane S apply (`V x`, `P x`, files not to touch, done-when additions). Also:

- **ZR/** is `core/src/zod-reader/`; **OA/** is `core/src/openapi/`; **PZ/** is `core/proof/zod-openapi/`; **ZI/** is `lib/tests-picture/design/zod-in/`.
- **Estimate** is written `authoring / total`, in minutes. The total adds 2 for the unit's own checks and 2 for its commit. Only the shared push, CI, review and waiting for the commit lock are outside. Untimed guesses: resize after Z01 and Z20. The 2 for a commit rests on the commit logs of 19 December 2026, whose longest Turbo run was 32 seconds.
- **Failing test** comes first and fails for the stated reason. **Break:** apply it, see the named test fail, undo it.
- **Every reader unit's test** holds one case read, compared with a hand-written model value, and one refused, with its place. It runs on Zod 4.5.0 and on the latest.
- **Each Z2 unit owns its cases:** `PZ/cases/<its name>.ts`, one for each construct it reads or refuses, alone in a module, each able to fail. Z93 judges them. In the metrics, "counted" means the number Z02 prints for that family.
- **No strings:** a pattern is parsed and printed by `grammar/regexp` (Z16, Z17). A number moves through `exact`. `$ref` is printed only by `grammar/uri` (SPEC-AR-3 needs that file named; A2c).
- **Never read** `_zod.bag`, a function's text, `RegExp.source` outside `grammar/regexp`, or `z.toJSONSchema`. Another library's conversion is not an oracle (SPEC-G-7).
- **Step back:** lane S's triggers, with the limit at 20 minutes **total**.

##### Wave Z0: instruments (parallel, now; on the prototype branch)

| Unit and outcome                                     | Boundary                                                                                                                                                                      | Depends                                    | Owns                                                                    | First failing test                                                                        | Break                                    | Done when                                                                                                                                                                                                     | Metric: today → target                                                                                                                         | Est.    | Reviewer                  |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------- |
| **Z01** Zod's facts are pinned                       | What the reader may rely on                                                                                                                                                   | Integrator adds `zod@4.5.0` under an alias | `ZI/facts.unit.test.ts`                                                 | The alias does not resolve                                                                | Assert that `bag` holds a minimum        | `PT design/zod-in/facts` passes on both versions                                                                                                                                                              | Facts pinned: 0 → the 13 rows above                                                                                                            | 10 / 14 | type-expert               |
| **Z02** Every construct is listed                    | The inventory, recomputed from Zod, `zod/mini` included                                                                                                                       | None                                       | `ZI/inventory.ts`, test                                                 | `mac` is missing from Zod's own `$ZodStringFormats` type, so the type alone is not enough | Remove one entry                         | `PT design/zod-in/inventory` prints the count for each family, and every trait a Zod class carries                                                                                                            | Constructs with a decision (read, refused, pending a clause): 0 → 40 definition types, 32 typed formats, 258 exports, and the checks it counts | 12 / 16 | type-expert               |
| **Z03a** A module's contents are judged              | Version, exports                                                                                                                                                              | None                                       | `ZI/exports.ts`, test                                                   | A module of Zod 3 schemas is accepted                                                     | Skip the version check                   | `PT design/zod-in/exports`: no schema, Zod 3 and 4.4 each refused; a module holding another Zod copy is read                                                                                                  | Faults told apart: 0 → 3                                                                                                                       | 8 / 12  | type-expert               |
| **Z03b** A module is loaded in a child process       | Loading by `tsx`, with a deadline                                                                                                                                             | Integrator adds `tsx`                      | `ZI/load.ts`, `ZI/child.ts`, test                                       | `process.exit(0)` at import is taken for success                                          | Trust the exit code                      | `PT design/zod-in/load`: a throw, an early exit 0, a hang and a live timer each end in one named result within the deadline; an `enum` loads                                                                  | Endings told apart: 0 → 4                                                                                                                      | 12 / 16 | security-expert           |
| **Z04a** A default is proven to be data              | Checker: literal data at a call that resolves to Zod's own `.default`                                                                                                         | None                                       | `ZI/audit-defaults.ts`, test                                            | `.default(String(process.pid))` passes                                                    | Accept any argument that is not callable | `PT design/zod-in/audit-defaults`: literals, negative numbers, arrays and objects of them, `as const`; a computed value, a spread, a cast refused                                                             | Routes refused: 0 → the 20 of `frag.ts`; ordinary defaults accepted: 4 of 4                                                                    | 12 / 16 | type-expert               |
| **Z04b** Every other route is refused                | `any` receivers, `.call`, `Reflect.apply`, `new ZodDefault`, `z._default`, destructuring, a computed member of a schema, `.clone(def)`; and brands, message functions, `when` | None                                       | `ZI/audit-routes.ts`, test                                              | `recv.default(fn)`, with `recv` typed `any`, passes unseen                                | Look only at resolved calls              | `PT design/zod-in/audit-routes`; a key named `default` in a shape is no fault                                                                                                                                 | Hidden constructs found: 0 → 5 (`default`, `prefault`, `brand`, message function, `when`)                                                      | 14 / 18 | type-expert               |
| **Z05** The audit knows what it cannot see           | Schemas from declaration-only modules                                                                                                                                         | None                                       | `ZI/audit-dependencies.ts`, test                                        | A default inside a `.d.ts`-only dependency passes                                         | Ignore declaration files                 | `PT design/zod-in/audit-dependencies` refuses a call into such a module that gives a schema, naming the import                                                                                                | Forms refused: 0 → 2 (typed as a default, typed as any schema)                                                                                 | 10 / 14 | type-expert               |
| **Z06** Zod is the judge of its own source           | Decisions of the source schema                                                                                                                                                | None                                       | `ZI/judge-zod.ts`, test                                                 | A wrong output schema is called right                                                     | Give the judge one schema twice          | `PT design/zod-in/judge-zod`: source `safeParse` against ajv on the output component, closed over its references; names shape, value and both decisions; `multipleOf: 0.1` is judged in decimals, as Zod does | Planted faults caught: 0 → 5                                                                                                                   | 10 / 14 | test-expert               |
| **Z08** Formats are measured                         | Zod's decision against its pattern and against JSON Schema's format                                                                                                           | Z02                                        | `ZI/formats.unit.test.ts`                                               | `time` is classed as agreeing                                                             | Drop the sample `12:00:00`               | `PT design/zod-in/formats` prints, for each format and version: pattern is enough, code as well, or format differs                                                                                            | Formats measured: 11 → the 32 of Z02                                                                                                           | 12 / 16 | test-expert               |
| **Z09** The fixtures survive the swap                | Pinned source modules                                                                                                                                                         | None                                       | `core/proof/fixtures/zod/**` on the branch; until S01, `ZI/fixtures/**` | X3.2 would delete the only hand-written modules                                           | Change one byte                          | The 11 modules and `payloads.ts` load from the new place, with a digest each                                                                                                                                  | Modules kept: 0 → 11                                                                                                                           | 6 / 10  | test-expert               |
| **Z49** The prototype writes a Zod module's document | `design/slice/write/openapi`, extended: `openapi: 3.2.1`, `info` given, components and no paths                                                                               | P5g accepted                               | `slice/write/openapi/module*`                                           | The prototype writes 3.1 and needs paths                                                  | Leave out `info`                         | `PT design/slice/write/openapi`, judged by `refusals/judge.ts` at the pinned 3.2 schemas, `schema-base` included (the plain schema passes `type: "strin"`)                                                    | Documents of components alone that are valid: 0 → 1                                                                                            | 12 / 16 | architecture-expert-betty |

**Step back Z0.** _Is every construct in Z02 either visible at runtime or refused by the audit unless proven safe?_ Yes: ZA1 states the technique as tried. No: that construct becomes a refusal in ZA1 before any reader is written.

##### Wave ZA: clauses (ZA1 to ZA7 parallel, then Z-A1 to Z-A4 in series)

Common fields are lane A's. Each of ZA1 to ZA7 owns one file in the version's draft folder. **Failing test:** a required item has no text. **Break:** delete one item; the list check fails. **Done when:** every item named has text, and `pnpm exec markdownlint-cli2 <file>` and `pnpm exec prettier --check <file>` exit 0.

| Unit and outcome                                         | Clauses                                                                                                                                                                                                                                                                                                                                                                                                                | Depends                 | Owns                                | Metric: today → target                                                                     | Est.    | Reviewer                  |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------ | ------- | ------------------------- |
| **ZA1** How Zod is read                                  | SPEC-N-3, with the proof a default needs and the limit on nodes; SPEC-AR-3: `grammar/regexp`, and the audit's use of the compiler outside `tree/compiler.ts`, each a named file; a replaced `_zod.run` as a stated limit                                                                                                                                                                                               | Z01, Z04a, Z04b, Z05    | `zod-reading.md`                    | Questions in text: 0 → 5                                                                   | 12 / 16 | type-expert               |
| **ZA1b** How a module is loaded, and when it is not read | SPEC-AR-6: loading **runs the module's code**, with the operator's rights, "on the footing of a build script". The child process and its deadline bound a hang, and are no sandbox. `tsx` is the named loader and a new product dependency. SPEC-FV-3: does not load, or gives no result; no schema; version out of range; two schemas of one name. `zod/mini` is read, but its `_default` and `_prefault` are refused | Z03a, Z03b              | `zod-loading.md`                    | 0 → 4 cases, and the trust stated                                                          | 10 / 14 | security-expert           |
| **ZA2** Unit map, names, input                           | SPEC-C-2, SPEC-PR-3: the three-part input; name order; export aliases, and two brands on one instance; a name OpenAPI's component grammar refuses (`$Pet`)                                                                                                                                                                                                                                                             | Z03a                    | `zod-input.md`                      | 0 → 5                                                                                      | 12 / 16 | architecture-expert-betty |
| **ZA3** Rows: strings, patterns and formats              | Appendix B, with the flags and the patterns that are refused                                                                                                                                                                                                                                                                                                                                                           | Z02, Z08                | `rows-zod-strings.md`               | Constructs with a row: 0 → its counted families                                            | 14 / 18 | type-expert               |
| **ZA4** Rows: numbers, values, arrays, records           | Appendix B                                                                                                                                                                                                                                                                                                                                                                                                             | Z02                     | `rows-zod-values.md`                | As above                                                                                   | 12 / 16 | type-expert               |
| **ZA5** Rows: objects, choices, wrappers, two sides      | Appendix B, SPEC-G-4, SPEC-P-1, SPEC-P-2, Appendix A (`.brand`, `.prefault`, messages)                                                                                                                                                                                                                                                                                                                                 | Z02, Z04b               | `rows-zod-objects.md`               | As above                                                                                   | 14 / 18 | type-expert               |
| **ZA6** Rows: the model to OpenAPI 3.2.1                 | Appendix B: aliases, the parts this input cannot give (refused by name), `format` under the OpenAPI dialect (SPEC-P-3)                                                                                                                                                                                                                                                                                                 | Wave A-5, Z49           | `rows-openapi-output.md`            | Part kinds with a row: 0 → 12, and schemas                                                 | 14 / 18 | architecture-expert-betty |
| **ZA7** The corpus and its record                        | SPEC-C-2 corpus                                                                                                                                                                                                                                                                                                                                                                                                        | Z09                     | `corpus-zod.md`                     | Modules named with digest and licence: 0 → Z09's 11, Castr's own for Oak, and OCE's chosen | 8 / 12  | assumptions-expert        |
| **Z-A1** One text                                        | All of the above, as A6f                                                                                                                                                                                                                                                                                                                                                                                               | ZA1 to ZA7              | `assembled.md`                      | Wordings per clause: one                                                                   | 12 / 16 | docs-adr-expert           |
| **Z-A2** One attack, evidence against text               | As A6g                                                                                                                                                                                                                                                                                                                                                                                                                 | Z-A1                    | None: findings only                 | Open findings: unknown → 0                                                                 | 14 / 18 | type-expert               |
| **Z-A3** In place, with the request to the owner         | As A6h; the two questions below                                                                                                                                                                                                                                                                                                                                                                                        | Z-A2, findings cured    | `docs/SPECIFICATION.md` on a branch | Questions put: 0 → 2                                                                       | 12 / 16 | release-readiness-expert  |
| **Z-A4** The approval recorded                           | As A6i                                                                                                                                                                                                                                                                                                                                                                                                                 | The owner's typed words | Change log row                      | Approval records: 0 → 1                                                                    | 4 / 8   | code-expert               |

**Step back ZA.** _Does any row need a model change?_ Yes: it returns to lane A's model clauses, and that construct's reader unit waits. No: wave Z1 starts on approval.

##### Wave Z1: frame (Z10 to Z12 and Z16 parallel, then the rest)

All depend on X5.3 and Z-A4.

| Unit and outcome                              | Boundary                                                                                                                                                                                                                           | Depends  | Owns                                                                                                    | First failing test                                      | Break                                                                                                                                                  | Done when                                                                                                                                        | Metric: today → target                                | Est.    | Reviewer                  |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- | ------- | ------------------------- |
| **Z10** The table is total                    | Dispatch by kind, every other construct refused                                                                                                                                                                                    | Wave     | `ZR/frame/{table,context}.ts`; stubs in `ZR/{kinds,arrays,objects,shapes,checks,formats,said,refused}/` | A missing entry compiles                                | Add an unknown `def.type` at runtime: it must be refused, never passed. The same for a trait Z02 does not list, such as a class made by `$constructor` | `V src/zod-reader/frame`                                                                                                                         | Kinds with an entry: 0 → 40                           | 12 / 16 | architecture-expert-betty |
| **Z11** Loader in the product                 | Z03a and Z03b moved, with rejections. The reader runs in the child, and the model comes back as data                                                                                                                               | Wave     | `ZR/load/*`                                                                                             | An early exit 0 gives an empty document                 | As Z03b                                                                                                                                                | `V src/zod-reader/load`                                                                                                                          | SPEC-FV-3 cases: 0 → 3                                | 12 / 16 | security-expert           |
| **Z12** Audit in the product                  | Z04a, Z04b and Z05 moved, with rejections; runs **before** the module is loaded. Behind it: a default met at runtime whose value is not that of a proven call is refused                                                           | Wave     | `ZR/audit/*`                                                                                            | The module runs although the audit refused              | Swap the order                                                                                                                                         | `V src/zod-reader/audit`                                                                                                                         | Routes refused: 0 → 20; hidden constructs: 0 → 5      | 14 / 18 | type-expert               |
| **Z13** Names                                 | Exports, `components` registries, `.meta({id})`; one instance exported twice, with two brands too: the first name in source order is the component, the others refer to it, and each is reported                                   | Z10, Z11 | `ZR/frame/names.ts`                                                                                     | Two schemas with one `id` are accepted                  | Take the last one silently                                                                                                                             | `V src/zod-reader/frame/names`                                                                                                                   | Naming cases: 0 → 6                                   | 12 / 16 | architecture-expert-fred  |
| **Z14** References by identity                | A use, a use with its own words, a derived schema, a clone with its own `id`                                                                                                                                                       | Z10      | `ZR/frame/references.ts`                                                                                | A schema used twice is written twice                    | Compare by structure, not identity: two equal schemas of different names merge                                                                         | `V src/zod-reader/frame/references`: `.describe` on a named schema stays a reference; `.min` on one does not, nor does a clone with its own `id` | Forms: 0 → 4                                          | 12 / 16 | type-expert               |
| **Z15** Places                                | Export name, steps within it, line and column of the export                                                                                                                                                                        | Z10, Z12 | `ZR/frame/place.ts`                                                                                     | A refusal says no place                                 | Give the module's first line for all                                                                                                                   | `V src/zod-reader/frame/place`                                                                                                                   | Refusals without a place: unmeasured → 0              | 8 / 12  | type-expert               |
| **Z16** A pattern is a tree                   | `grammar/regexp`: a named parser (`@eslint-community/regexpp` 4.12.2, which builds a tree and nothing else) and its exact reverse, printed from the tree                                                                           | Wave     | `core/src/grammar/regexp/{parse,print,index}.ts`                                                        | `/^a\-b$/` printed with its escape is invalid under `u` | Print the parser's `raw` text                                                                                                                          | `V src/grammar/regexp`: every pattern in Zod's `regexes`, parsed, printed and parsed again, gives the same tree                                  | Node types printed: 0 → every one the parser can give | 14 / 18 | type-expert               |
| **Z17** A pattern keeps its meaning under `u` | `i` written as the characters it matches; `m` and `s` as the assertions and sets they mean; `g` and `d` change no decision; `y`, `v` and `iu` refused; without `u`, a term that counts code units refused, with "add the `u` flag" | Z16      | `core/src/grammar/regexp/unicode*`                                                                      | `/^a$/i` refuses `A`                                    | Drop the `i`                                                                                                                                           | `V src/grammar/regexp/unicode`: the original against the printed one, on samples outside the basic plane too                                     | Disagreements over the patterns of `rx.mts`: 21 → 0   | 14 / 18 | type-expert               |

**Step back Z1.** _Can two authors each finish a Z2 family without opening one file?_ No: split the stub now. Then the frame is frozen.

##### Wave Z2: the readers (all parallel; each owns its own file and test)

All depend on Z10 and Z14. Z21 to Z25 also depend on Z17, and print every pattern through it. Done when: `V src/zod-reader/<path>`, and the unit's cases are in `PZ/cases/` (Conventions).

| Unit and outcome                           | Boundary                                                                                                                                                                                              | Owns                                        | First failing test                                        | Break                                                                                             | Metric: constructs read or refused, today → target                                                                                 | Est.    | Reviewer                  |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------- |
| **Z20** Strings and their lengths          | `string`; `min`, `max`, `length`                                                                                                                                                                      | `ZR/kinds/string.ts`, `ZR/checks/length.ts` | `.length(2)` sets one bound                               | Swap the bounds                                                                                   | 0 → 4                                                                                                                              | 8 / 12  | type-expert               |
| **Z21** Stated patterns                    | `regex`, `includes` with position, `startsWith`, `endsWith`, `lowercase`, `uppercase`                                                                                                                 | `ZR/checks/pattern.ts`                      | `startsWith('a.b')` accepts `axb`                         | Read Zod's pattern for `includes('a', {position: 2})` and not its data; `"\n\na"` is then refused | 0 → 6; a position above 1 counts code units, and is refused                                                                        | 10 / 14 | type-expert               |
| **Z22** Template literals                  | `z.templateLiteral`                                                                                                                                                                                   | `ZR/kinds/template.ts`                      | The text `a.` matches `ax`                                | Read `parts` as text                                                                              | 0 → 1; a part with a counted length is refused by Z17                                                                              | 8 / 12  | type-expert               |
| **Z23a** Dates and times                   | `datetime`, `date`, `time`, `duration`, with precision, offset and local                                                                                                                              | `ZR/formats/time.ts`                        | `datetime({precision: 3})` loses the precision            | Read the name and drop the options                                                                | 0 → 4, each by its ZA3 row                                                                                                         | 12 / 16 | type-expert               |
| **Z23b** Addresses and identifiers         | `email` with its pattern, `uuid`, `url` with protocol, hostname and `normalize`, `ipv4`, `ipv6`, `hostname`                                                                                           | `ZR/formats/named.ts`                       | `url({protocol: /^https$/})` accepts `http:`              | Same                                                                                              | 0 → 6; `normalize` refused, because it changes the value                                                                           | 12 / 16 | type-expert               |
| **Z24** Formats a pattern says whole       | `guid`, `uuidv4`, `v6`, `v7`, `nanoid`, `cuid`, `cuid2`, `ulid`, `xid`, `ksuid`, `mac`, `cidrv4`, `e164`, `emoji`, `hex`, `hash`, `currencyCode`, `stringFormat` with a pattern                       | `ZR/formats/pattern.ts`                     | A `uuidv4` schema accepts a v7 value                      | Use the latest Zod's pattern on a 4.5 schema                                                      | 0 → 18; the instance's own pattern                                                                                                 | 12 / 16 | type-expert               |
| **Z25** Formats that run code              | `base64`, `base64url`, `jwt`, `cidrv6`, `creditCard`, `iban`, `json_string`, `stringFormat` with a function                                                                                           | `ZR/formats/code.ts`                        | `base64` is read as its 4.6 pattern and accepts `a`       | Same                                                                                              | 0 → 8, each by its ZA3 row: limit or refusal                                                                                       | 12 / 16 | type-expert               |
| **Z26** Numbers                            | Bounds, `multipleOf`, `int`, `safe`, `int32`, `uint32`, `float32`, `float64`                                                                                                                          | `ZR/kinds/number.ts`, `ZR/checks/number.ts` | `z.int()` loses the safe-integer bounds                   | Drop `inclusive`                                                                                  | 0 → 8 forms; a bound that is not finite refused                                                                                    | 12 / 16 | type-expert               |
| **Z27** Boolean, null, any value, no value | `boolean`, `null`, `any`, `unknown`, `never`                                                                                                                                                          | `ZR/kinds/plain.ts`                         | `never` accepts                                           | Read `never` as `unknown`                                                                         | 0 → 5                                                                                                                              | 6 / 10  | code-expert               |
| **Z28** Literals and enums                 | `literal`, `enum`, `nativeEnum`                                                                                                                                                                       | `ZR/kinds/values.ts`                        | A numeric TypeScript enum yields its reverse names        | Read the keys                                                                                     | 0 → 3; `undefined` and bigint members refused                                                                                      | 10 / 14 | type-expert               |
| **Z29** Arrays                             | `array`, `min`, `max`, `length`, `nonempty`                                                                                                                                                           | `ZR/arrays/array.ts`                        | Bounds lost                                               | Read a string's bounds as an array's                                                              | 0 → 5                                                                                                                              | 8 / 12  | code-expert               |
| **Z30** Tuples                             | Positions, rest, optional tail, a default before a required position                                                                                                                                  | `ZR/arrays/tuple.ts`                        | An optional tail is required                              | Test for the class `ZodOptional`; a default at the tail is then missed                            | 0 → 3                                                                                                                              | 10 / 14 | type-expert               |
| **Z31** Object fields                      | Shape, presence, getters                                                                                                                                                                              | `ZR/objects/fields.ts`                      | A key under `.default()` is required                      | Test `optin === 'optional'`                                                                       | 0 → 3; a getter that throws or returns no schema refused; a key named `__proto__` kept as a key                                    | 12 / 16 | type-expert               |
| **Z32** Unknown keys                       | Closed, open, constrained, stripped                                                                                                                                                                   | `ZR/objects/keys.ts`                        | `z.object()` is read as closed                            | Read no catchall as unstated                                                                      | 0 → 4 (SPEC-P-1)                                                                                                                   | 8 / 12  | type-expert               |
| **Z33** Records                            | String and pattern keys; a finite key set in any form (enum, literals, their union, under `readonly` or `lazy`), all keys or `partialRecord`; optional and default values; `looseRecord`; number keys | `ZR/objects/record.ts`                      | A record on a union of two literals accepts a missing key | Test for `enum` alone                                                                             | 0 → 6; where the value may be absent, so may the key                                                                               | 14 / 18 | type-expert               |
| **Z34** Choices                            | `union`, `xor`, `discriminatedUnion` with `unionFallback`                                                                                                                                             | `ZR/shapes/choice.ts`                       | A discriminated union is read as `xor`                    | Decide by `inclusive`                                                                             | 0 → 3                                                                                                                              | 12 / 16 | type-expert               |
| **Z35** Intersections                      | `intersection`, `.and`                                                                                                                                                                                | `ZR/shapes/together.ts`                     | Two strict objects refuse every value                     | Drop `unknownKeys: 'together'`                                                                    | 0 → 2                                                                                                                              | 12 / 16 | architecture-expert-wilma |
| **Z36** Wrappers                           | `optional`, `exactOptional`, `nullable`, `nullish`, `nonoptional`, `readonly`                                                                                                                         | `ZR/shapes/wrap.ts`                         | `.optional().nonoptional()` may be absent                 | Unwrap to the innermost                                                                           | 0 → 6; `optional` at no key refused                                                                                                | 10 / 14 | type-expert               |
| **Z37** Defaults                           | `.default`, `.prefault`                                                                                                                                                                               | `ZR/shapes/default.ts`; needs Z12           | A prefault is read as unchecked                           | Swap `checked`                                                                                    | 0 → 2; the value is the proven literal, and every other route is refused by Z12                                                    | 12 / 16 | type-expert               |
| **Z38** Recursion                          | `lazy`, getters, two-step cycles, `z.json()`                                                                                                                                                          | `ZR/shapes/lazy.ts`                         | A cycle with no name does not end                         | Limit depth and not nodes: two getters a level then run on. The test has a deadline               | 0 → 4. A cycle with no name is referred to by its place, and no name is invented; more than the limit of nodes ZA1 sets is refused | 14 / 18 | architecture-expert-wilma |
| **Z39** What is said                       | `.describe`, `.meta`: title, description, examples, default, deprecated, read-only, write-only                                                                                                        | `ZR/said/registry.ts`                       | `.meta({minLength: 3})` becomes a constraint              | Spread the metadata into the schema                                                               | 0 → 8 keys; any other key refused by name; a `default` in metadata inserts nothing                                                 | 12 / 16 | type-expert               |
| **Z40a** Author's checks are refused       | `refine`, `superRefine`, `check`, `property`, `custom`, `instanceof`, a check with its own `when` (found by Z12)                                                                                      | `ZR/refused/checks.ts`                      | `.refine` after `.min` is dropped and the rest read       | Skip unknown checks                                                                               | 0 → 7                                                                                                                              | 8 / 12  | test-expert               |
| **Z40b** What changes a value is refused   | `overwrite` with `trim`, `normalize`, `toLowerCase`, `toUpperCase` and `slugify`; `transform`, `pipe`, `preprocess`, `codec`, `stringbool`, `catch`, `coerce`, `success`                              | `ZR/refused/changes.ts`                     | `.trim()` is dropped and the rest read                    | Skip `overwrite`                                                                                  | 0 → 14                                                                                                                             | 10 / 14 | test-expert               |
| **Z41** Values outside JSON are refused    | `date`, `bigint`, `int64`, `uint64`, `map`, `set`, `symbol`, `undefined`, `void`, `nan`, `file` with its size and type checks, `function`, `promise`                                                  | `ZR/refused/outside.ts`                     | `z.literal(1n)` gives `null`, as it does today            | Same                                                                                              | 0 → 13                                                                                                                             | 8 / 12  | code-expert               |
| **Z42** Brands and messages                | What ZA5 decides                                                                                                                                                                                      | `ZR/said/types.ts`; needs Z12               | A brand leaves no trace                                   | Remove the report entry                                                                           | 0 → 2, each in the run report                                                                                                      | 8 / 12  | type-expert               |

**Step back Z2.** _Does every entry Z02 counts have a case in `PZ/cases/`?_ No: the missing construct is a unit. _Did any unit read `bag`, or a function's text?_ Yes: redo it.

##### Wave Z3: the OpenAPI writer (after Z-A4; Z50 first, then parallel)

**Port, do not rewrite.** P5g returns Oak's whole document now, its schemas bound, with three kinds of difference, all of notation: an empty `parameters`, `example` for `examples`, and `enum` of one value for `const` (commit `0a61f35f` of `design/model-prototype`). Each unit moves its part of `slice/write/openapi`, at 3.2.1, with its tests.

**Only what this lane's input can give is written**: schemas, document content, and endpoints in F27's type. Z50 refuses every other part and field by name: encodings, links, callbacks, webhooks, a discriminator, `xml`, shared parts other than schemas and security schemes.

Done when: `V src/openapi/<path>`, and the fixture passes `refusals/judge.ts` at the pinned 3.2 schemas, `schema-base` included. **Break for all:** leave one stated field unwritten; the frame must refuse it, not lose it.

| Unit and outcome                      | Boundary                                                                                 | Owns                                         | First failing test                            | Extra break                       | Metric: today → target                                  | Est.    | Reviewer                  |
| ------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------- | --------------------------------------------- | --------------------------------- | ------------------------------------------------------- | ------- | ------------------------- |
| **Z50** Frame                         | Every part kind and field: written, or refused by name; `openapi: 3.2.1`                 | `OA/frame/*`                                 | A link is dropped without a word              | Write 3.1.0                       | Part kinds with an entry: 0 → 12                        | 12 / 16 | architecture-expert-betty |
| **Z51** Information                   | `info`, contact, licence, servers with variables, external documentation                 | `OA/api/{info,servers}.ts`                   | `licence.identifier` and `url` both written   | None                              | Fields with a test: 0 → each ZA6 lists                  | 8 / 12  | code-expert               |
| **Z52** Security and tags             | Requirements, five scheme types, flows, tag parent and kind                              | `OA/api/{security,tags}.ts`                  | An AND group becomes OR                       | Flatten the groups                | Scheme types: 0 → 5                                     | 10 / 14 | security-expert           |
| **Z53** Paths and operations          | The methods and fields F27's type holds                                                  | `OA/paths/{path-item,operation}.ts`          | Two methods of one path make two path items   | Same                              | Oak's operations written from F27's definitions: 0 → 32 | 10 / 14 | architecture-expert-fred  |
| **Z54** Parameters and headers        | Locations, style and explode that F27's type holds                                       | `OA/parameters/{parameter,header}.ts`        | A stated default style is dropped             | Write what the source left unsaid | Locations: 0 → those F27's type holds                   | 10 / 14 | architecture-expert-fred  |
| **Z55** Bodies and media              | `required`, media types, the schema, examples                                            | `OA/content/{body,media}.ts`                 | A stated `required: false` is dropped         | Same                              | Fields with a test: 0 → each ZA6 lists                  | 8 / 12  | code-expert               |
| **Z57** Responses                     | Status keys, descriptions, headers                                                       | `OA/content/response.ts`                     | `4XX` written as `400`                        | Same                              | Status forms: 0 → 3                                     | 8 / 12  | architecture-expert-fred  |
| **Z59** Component maps and extensions | `schemas` and `securitySchemes`; `x-` where document content gives one                   | `OA/parts/*`                                 | An `x-` field given in `info` is lost         | Write an empty map                | Maps: 0 → 2, the rest refused by Z50                    | 8 / 12  | architecture-expert-betty |
| **Z60** Schemas                       | The JSON Schema writer with `#/components/schemas/` references; no `$schema`, no `$defs` | `OA/schemas/schema.ts`; needs S23 and lane F | `$ref` to `#/$defs/`                          | Same                              | Oak's outermost schemas written: 0 → 206                | 8 / 12  | type-expert               |
| **Z62** Component names               | Names outside `[a-zA-Z0-9._-]`, aliases as a component holding one `$ref`                | `OA/schemas/names.ts`                        | `$Pet` is written and the document is invalid | Drop the character                | Collisions unseen: unknown → 0                          | 10 / 14 | architecture-expert-fred  |

**Step back Z3.** _Does the product write what the prototype wrote, valid as 3.2.1?_ No: fix the part before anything composes it.

##### Wave Z4: model values only Zod makes (parallel)

Kinds no OpenAPI source gives, so lanes F and T write none of them. Each owns one new file under `core/src/json-schema/sides/`. Done when: `V src/json-schema/sides/<file>`, and Z06's judge agrees.

| Unit and outcome                        | Depends                         | Owns                 | First failing test                       | Break                                            | Metric: today → target                                        | Est.    | Reviewer                  |
| --------------------------------------- | ------------------------------- | -------------------- | ---------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------- | ------- | ------------------------- |
| **Z70** First match, and stripped keys  | Z32, Z34                        | `{first,dropped}.ts` | A stripped object refuses an unknown key | Close it                                         | Kinds written: 0 → 2; each stripped object reported           | 10 / 14 | type-expert               |
| **Z71** An absent value becomes another | Z37                             | `absent-becomes.ts`  | The key is in `required`                 | Same                                             | 0 → 2 (`checked` and not); each reported with place and value | 10 / 14 | type-expert               |
| **Z72** Keys judged together            | Z35, T1.7 (`allOf`)             | `together.ts`        | Two closed objects refuse every value    | Put `additionalProperties: false` in each branch | 0 → 1; what cannot be closed by value is refused              | 14 / 18 | architecture-expert-wilma |
| **Z73** Number keys and loose records   | Z33, T2.8 (`patternProperties`) | `record-keys.ts`     | Key `x` is accepted for a number key     | Drop the key pattern                             | 0 → 2                                                         | 10 / 14 | type-expert               |

**Step back Z4.** _Is there a model value the Zod reader can make that this writer neither writes nor refuses?_ Yes: that is a unit. No: compose.

##### Wave Z5: composition (Z80 and Z81 parallel; then Z82; then Z83)

| Unit and outcome                  | Boundary                                                                  | Depends            | Owns                                                                    | First failing test                              | Break                                     | Done when                      | Metric: today → target                               | Est.    | Reviewer                  |
| --------------------------------- | ------------------------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------- | ------------------------------ | ---------------------------------------------------- | ------- | ------------------------- |
| **Z80** Document content is given | `info` and the rest, as data into the model                               | Z51, Z52           | `core/src/describe/content*`                                            | A missing title is filled in                    | Supply "Untitled"                         | `V src/describe/content`       | Values invented: 0                                   | 10 / 14 | architecture-expert-betty |
| **Z81** Endpoints are given       | F27's data type, read into boundaries; each slot an address in the module | Z13, F27           | `core/src/describe/endpoints*`                                          | An address the module does not hold is accepted | Point two statuses at each other's schema | `V src/describe/endpoints`     | Endpoint definitions accepted: 0 → the 32 F27 writes | 14 / 18 | architecture-expert-fred  |
| **Z82** One entry point           | Module path, content and endpoints in; document, data and report out      | Z2 to Z4, Z80, Z81 | `core/src/compile/zod-to-openapi*`, the line in `index.ts` (integrator) | A refusal still gives a document                | Return both                               | `V src/compile/zod-to-openapi` | Entry points: 0 → 1                                  | 10 / 14 | architecture-expert-fred  |
| **Z83** The report is whole       | Stripped objects, defaults, brands, messages, limits, exports not read    | Z82                | `core/src/report/zod*`                                                  | A default is written and not reported           | Drop an entry kind                        | `V src/report/zod`             | Entry kinds: 0 → 6                                   | 10 / 14 | type-expert               |

**Step back Z5.** _Could someone with only a Zod module and a title use this, without reading Castr's code?_ No: fix the surface; do not add a flag.

##### Wave Z6: proof from outside (Z90a, Z90b and Z91 first; then Z93; the rest parallel; Z97 last)

These units own tests only. `PZ/` imports nothing from `core/src` but its index. A fault goes back to its family.

**What it needs of lane T**, by construct: number bounds, `multipleOf` and `int32` (T1.1); string lengths and `pattern` (T1.2); date, time, address and `uuid` formats (T1.3a, T1.3b); array lengths (T1.4); `allOf` (T1.7); `true` and `false` as schemas (T1.8); `examples` (T1.9); `propertyNames` (T2.7); `patternProperties` (T2.8); `prefixItems` (T2.9); object and array members of `enum` (T2.16); `deprecated`, `readOnly`, `writeOnly` (T2.17); `contentEncoding`, if a ZA3 row writes it (T2.19).

| Unit and outcome                                         | Boundary                                                                                                     | Owns                                                | First failing test                               | Break                                             | Done when                                                                                       | Metric: today → target                                                           | Est.    | Reviewer                 |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------- | ------------------------ |
| **Z90a** Samples of single values                        | Strings, formats, numbers, literals; walks the Zod definition itself, apart from the reader                  | `PZ/samples/values*`                                | A bound yields no value on each side             | Offer accepted values only                        | `P proof/zod-openapi/samples/values`                                                            | Constructs sampled: 0 → the counted ones that are read                           | 12 / 16 | test-expert              |
| **Z90b** Samples of structures                           | Arrays, tuples, objects, records, choices, recursion; as above                                               | `PZ/samples/structures*`                            | No sample has an unknown key                     | Same                                              | `P proof/zod-openapi/samples/structures`                                                        | As above                                                                         | 12 / 16 | test-expert              |
| **Z91** The corpus                                       | (a) the module Castr writes for Oak's v1; (b) the 11 fixtures; (c) the OCE schema modules ZA7 chose          | `core/proof/fixtures/zod/**`, its record; needs ZA7 | An unpinned file is accepted                     | Change one byte                                   | `P proof/zod-openapi/corpus`                                                                    | Modules pinned: 11 → the number ZA7 lists                                        | 10 / 14 | test-expert              |
| **Z93** Decisions                                        | Z06's judge over the corpus and `PZ/cases/`                                                                  | `PZ/decisions*`                                     | Planted: `maxLength` lost; `oneOf` as `anyOf`    | Remove one case: the count must differ from Z02's | `P proof/zod-openapi/decisions`                                                                 | Disagreements outside named limits: unmeasured → 0; constructs without a case: 0 | 12 / 16 | test-expert              |
| **Z94a** Every constraint of the output matters          | SPEC-G-5: delete each from the document                                                                      | `PZ/deletion/output*`                               | A bound deleted from the document goes unseen    | Offer accepted values only                        | `P proof/zod-openapi/deletion/output` prints caught, excused and total                          | Uncaught: unmeasured → 0                                                         | 10 / 14 | test-expert              |
| **Z94b** Every constraint of the source arrives          | SPEC-G-5: delete each from the Zod definition, as a rebuilt schema                                           | `PZ/deletion/source*`                               | A bound the writer left out goes unseen          | Same                                              | `P proof/zod-openapi/deletion/source` prints the same                                           | Uncaught: unmeasured → 0                                                         | 12 / 16 | test-expert              |
| **Z95** What is said, named and referred to              | P5h's `slice/proof/from-zod.ts`, which reads a module back by address, ported; its walk against the document | `PZ/words*`                                         | A description moved to a sibling key goes unseen | A name lost; a reference written in place         | `P proof/zod-openapi/words`                                                                     | Descriptions, names and references lost: unmeasured → 0                          | 10 / 14 | test-expert              |
| **Z96** Validity and repeatability                       | `refusals/judge.ts` on every output; two processes, two time zones                                           | `PZ/valid*`                                         | `info` removed                                   | Sort keys by locale                               | `P proof/zod-openapi/valid`                                                                     | Invalid documents: unmeasured → 0; differing bytes: 0                            | 8 / 12  | code-expert              |
| **Z97** The pair may be advertised, and the branch lands | SPEC-PR-6 for this pair; README row                                                                          | `PZ/unbuilt*`, the README generator's input         | One unbuilt construct counts 0                   | Same                                              | `P proof/zod-openapi/unbuilt`; the row reads advertised only at 0; `main`'s count has not risen | `NOT-YET-BUILT` reachable: unmeasured → 0                                        | 8 / 12  | release-readiness-expert |

**Step back Z6.** _Would each proof still fail if Castr's reader and writer shared one misreading?_ Test it: teach both that `.max` is exclusive, and see Z93 fail. No: the sampler or judge leans on Castr; rewrite it.

##### Left in place for the round trip (the later feature)

1. The model keeps the unknown-key policy and both sides of a default. **Only the OpenAPI writer** picks a side.
2. What OpenAPI cannot say is in the report as data, with its address.
3. Endpoint data is one type, written and read.
4. The fixtures stay (Z09).

##### For the owner: two questions

1. **Which side does an OpenAPI schema state, when Zod strips keys or fills a default?** Zod accepts one shape and gives back another; an OpenAPI schema states one. Advised: what Zod **accepts**, everywhere, with each case reported. **Responses will then understate what is sent:** an object whose unknown keys are stripped is written as allowing them, and a field that a default always fills is written as optional, so a client's types will call it possibly absent. Requests are exact. This is common: 143 of the 542 objects in OCE's `*schema*` files strip keys.
2. **The input has three parts:** a Zod module; document content, whose title and version must be given; and, if wanted, endpoints as data. Advised: yes. Zod alone gives a valid document of schemas with no endpoints.

The rest is proposed text in the amendment: a brand changes no value, so it is reported and not written; a prefault is a default that is checked; an error message is not meaning, so it is reported; the corpus, with its modules from OCE.

##### Size

| Wave                     | Units  | Authoring, minutes   | Total, minutes         |
| ------------------------ | ------ | -------------------- | ---------------------- |
| Z0 Instruments           | 11     | 118                  | 162                    |
| ZA Clauses               | 12     | 138                  | 186                    |
| Z1 Frame                 | 8      | 98                   | 130                    |
| Z2 Readers               | 25     | 260                  | 360                    |
| Z3 OpenAPI writer        | 10     | 92                   | 132                    |
| Z4 Values only Zod makes | 4      | 44                   | 60                     |
| Z5 Composition           | 4      | 44                   | 60                     |
| Z6 Proof                 | 9      | 94                   | 130                    |
| **All**                  | **83** | **888 (14.8 hours)** | **1,220 (20.3 hours)** |

- No unit is above 18 minutes total. If ZA joins A-6, Z-A1 to Z-A4 fall away: 4 units and 58 minutes less.
- **Longest units in series, fully parallel:** 108 minutes to the approval (Z02, Z08, ZA3, Z-A1, Z-A2, Z-A3, Z-A4), and 138 after it (Z10, Z14, Z35, Z72, Z82, Z83, Z93, Z94b, Z97). Waiting for the units of lane T, pushes, CI, review and your approval come on top.

#### What the MOVE hold requires

The course holds MOVE "until SPEC-C-1's first acceptance part passes in this repository on Oak's latest v1 document, no construct of the source format is unbuilt (SPEC-PR-6, specification 0.7.0), and the example library's standard holds on its OpenAPI documents".

| Work                 | Before the move? | Source                                                                                                                                                   |
| -------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| X, with Oak right    | Yes              | "Oak documents pass here first (Recommended)" (owner's card)                                                                                             |
| T1, T2, T5           | Yes              | "no construct of the source format is unbuilt"                                                                                                           |
| T3                   | Yes              | SPEC-PR-6's check "decides the five cases itself" (SPEC-FV-1)                                                                                            |
| EC-1, 2, 3, 6 and T4 | Yes, as written  | "EC-0 to EC-3 and EC-6 precede the course's reader leg and, through it, MOVE". The course says the seat wrote this reading and "the owner can strike" it |
| EC-4, 5, 7           | Can follow       | "The JSON Schema documents wait for the second capability" (owner's card)                                                                                |
| OpenAPI 3.0.x input  | Can follow       | "Refuse it by version" (owner); SPEC-C-3                                                                                                                 |
| JSON Schema input    | Can follow       | SPEC-C-2                                                                                                                                                 |
| Z                    | Can follow       | Nothing waits for lane Z. If it is unfinished when lane M starts, it goes on in OCE                                                                      |

### C4. Lanes R, M and O: rehearsal, move, cutover

#### Shorthand

| Name        | Meaning                                                                                                                                       |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `C`, `E`    | Castr and OCE repository roots                                                                                                                |
| `N`         | The new core's workspace root or roots. `core/` in lane S's proposal, confirmed by the amendment; `N/tests-consumer` is `core/proof/consumer` |
| `RH`        | Rehearsal clone: a local clone of OCE, outside both repositories                                                                              |
| `CG`, `TG`  | `packages/sdks/oak-sdk-codegen/code-generation`, and `CG/typegen`                                                                             |
| `SDK`       | `packages/sdks/oak-curriculum-sdk/src`                                                                                                        |
| `V1`        | `C/lib/tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json`                                                                 |
| `vt <path>` | `pnpm --filter @oaknational/sdk-codegen exec vitest run <path>`                                                                               |

#### Assumptions

1. The new core is its own package, so it can be packed and installed before lane X. **R2 starts after wave F4**, which holds the entry points. Only the final re-run follows X.
2. OCE's v1 move may leave other names or another decoration method than R's stand-in. O's first unit measures that difference.
3. OCE's MCP templates stay as string templates. The AST rule binds Castr. In OCE only schema text leaves the templates.
4. The model gets a public editing surface (request 5 below). Without it, `oakUrl` decoration must keep reading the document and O cannot reach zero.
5. Estimates are agent time in minutes: writing, plus targeted commands. OCE's install, generation and full type-check have not been timed and may dominate. Resize after R1.1 and R1.2.
6. Nothing is published to a registry today (`E/docs/engineering/release-and-publishing.md:9`), so removing OCE's `schema` export breaks no outside user.

#### What R and O need from Castr (requests to lane A, for SPEC-N-4)

| #   | Need                                                                                                | Why                                                                       |
| --- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 1   | Read a document given as a value; return a result with located rejections                           | Row 1                                                                     |
| 2   | Each Zod schema exported by component name, and by operation, status and media type                 | Rows 4, 5                                                                 |
| 3   | Each parameter and request body schema exported separately                                          | Row 8: OCE modules import it, never its text                              |
| 4   | Endpoint data with description, example, default and bounds for each parameter                      | Rows 7, 10                                                                |
| 5   | Public model type, with functions to select operations and add a property to a response (P5f, F30b) | Row 14. `CG/schema-separation-decorators.ts` edits the raw document today |
| 6   | JSON Schema 2020-12 by parameter, body and response                                                 | Row 9                                                                     |

Two needs fall away:

- **Root type names (row 3)** are solved in OCE. `api-paths-types.ts` becomes five aliases of the form `export type { paths as Paths }`.
- **Inline names (row 6)** are solved by operation and status.

#### Fields common to every unit

- **Do not touch:** anything another unit in the wave owns; OCE's `.agent/practice-core/`, `.agent/directives/`, `.agent/rules/`, `.claude/rules/`, `AGENTS.md`, `CLAUDE.md`; hand edits to generated files; any lint, test or hook setting that weakens a check.
- **Integrator only:** `CG/codegen-core.ts`, `CG/codegen-core-helpers.ts`, `CG/codegen-core-file-operations.ts`, `TG/index.ts`, all `package.json` files, `pnpm-workspace.yaml`, `pnpm-lock.yaml`. Authors hand over a producer module and the wiring line.
- **Step back:** at the start, the midpoint and before handover; also at 20 minutes, a second failed check, or a file outside the owned list.
- **Parallel with:** every other unit in its wave, unless "Waits for" names one.
- **Steps:** write the failing test, see it fail, write the producer, pass, break the producer on purpose and see a failure, hand over the diff.
- **Outside the estimate:** hooks, push, CI, review and owner approval.

---

### Lane R: Rehearsal

**v1 input.** R clones OCE locally and replaces `schema-cache/api-schema-original.json` with `V1` (SHA-256 `dffc32ca…`, in the corpus `provenance.json`). The stand-in is its own commit, so it drops out after OCE's move.

`DEFERRED_PATHS` must change in the same commit. `CG/apply-deferred-paths.ts` throws when a configured path is absent, and v1 has no `/changelog` or `/changelog/latest`.

| Provable before OCE's v1 move                                 | Not provable until after it                      |
| ------------------------------------------------------------- | ------------------------------------------------ |
| Castr's output compiles and runs in OCE's configuration on v1 | OCE's own names and decoration choice            |
| Every OpenAPI reader can be replaced, and how                 | The correction layer and the MCP content audit   |
| Old and new validators compared on v1 responses               | Served tools on a preview deployment             |
| Which failures v1 causes and which Castr causes               | SPEC-C-1 part 2, which needs the real workspaces |

##### Wave R1: starts now

| ID, outcome                                                           | Boundary                               | Waits for                                | Owns                                                                | Failing test first                                  | Done when                                                                                                                                                                                                                              | Metric: today → target                                                                                           | Min | Reviewer           |
| --------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --- | ------------------ |
| **R1.1** Bench on v1                                                  | Getting OCE to run on v1; no Castr     | Nothing                                  | `RH`: cache file, `CG/excluded-paths.ts`                            | Generation throws on the absent changelog paths     | `pnpm --filter @oaknational/sdk-codegen sdk-codegen` exits 0 in `RH` (the turbo task also builds the generated package, which fails on v1's one GET that answers only 302); `git -C RH remote get-url --push origin` prints `DISABLED` | v1 generation runs: 0 → 1                                                                                        | 15  | config-expert      |
| **R1.2** What v1 breaks without Castr                                 | Baseline                               | R1.1                                     | `C/.agent/analysis-and-reports/oce-v1-baseline.md`                  | None; a measurement                                 | `pnpm exec turbo run build type-check test --continue --cache=local:rw` finishes and every failure is listed by file                                                                                                                   | Counted: 43 type errors in 16 files; 119 test files failing (`C/.agent/analysis-and-reports/oce-v1-baseline.md`) | 12  | assumptions-expert |
| **R1.3** Client contract (on the design branch after P3; kept by F38) | `openapi-fetch` 0.17.0 accepts `paths` | P's one-operation output                 | `N/tests-consumer/client.*`                                         | A module with string status keys must fail          | Type tests pass: 200 body, 404 body, the 302's typed `Location`, POST body required, absent methods `never`, unknown path refused                                                                                                      | Assertions: 0 → 6                                                                                                | 15  | type-expert        |
| **R1.4** Introspection contract (same)                                | Static Zod nesting                     | F object, array, enum and optional units | `N/tests-consumer/introspection.*`                                  | The same schemas typed as plain `ZodType` must fail | Four shapes compile and read real values                                                                                                                                                                                               | Shapes: 0 → 4                                                                                                    | 12  | type-expert        |
| **R1.5** Name table                                                   | Former name to v1 operation            | Nothing                                  | `D/slice/consumer/former-names.json` and test                       | Test expects all 30 to have a body, and fails       | 29 resolve; 1 is recorded as having no body                                                                                                                                                                                            | Resolved: 0 → 29 of 30                                                                                           | 8   | code-expert        |
| **R1.6** Recorded v1 responses                                        | Evidence from the live API             | Owner decision 1                         | Recorder script in `D/slice/consumer/`; recordings kept outside git | Recorder refuses to run without a key               | One 200 for each JSON operation the key can reach, plus a 400 and a 404; no key in any file                                                                                                                                            | Recordings: 0 → up to 31 operations                                                                              | 15  | security-expert    |

**Notes**

- R1.3 to R1.6 are written on the prototype branch; F38 moves them into `core/proof/consumer/`.
- **R1.1.** Clone with `git clone --no-hardlinks $E $RH`, then `git remote set-url --push origin DISABLED`. A clone's origin is `E` itself, so a push would reach it. `turbo.json` enables the remote cache, so keep writes local; check the `--cache` syntax against the installed Turbo. The check-restricted entries may have to stay deferred for the old generators, so record that.
- **R1.3.** Start from `lib/tests-picture/prototypes/paths-type.gen.test.ts` on `origin/feat/paths-type-prototype`. Compile with OCE's `tsconfig.base.json` options, which do not set `exactOptionalPropertyTypes`, and again with it set. Castr's peer range is `^0.15.0` and must move to `^0.17.0`.
- **R1.4.** The shapes come from:
  - `SDK/mcp/ontology-data.ts:28`
  - `SDK/lesson-resource-helpers.ts:21`
  - `SDK/response-augmentation.ts:30`
  - `SDK/mcp/aggregated-search/year-filter-schema.ts:27-28`

  `ZodExactOptional` also has `unwrap()` in Zod 4.6.7, so `.exactOptional()` should pass.

- **R1.5.** `LessonAssetResponseSchema` is the one without a body: v1's `getAssetsGetLessonAsset` has a 302 and no 200. OCE uses only 11 of the 30 as schemas.

##### Wave R2: one patch for each artefact, each a draft of an O pull request

Each author takes a worktree of `RH`. R2.1 goes first; the rest run in parallel. Tests sit beside the files.

| ID, outcome                               | Boundary                                      | Waits for                        | Owns                                                                                                                                             | Failing test first                                                                                                                | Done when                                                                                                                                        | Metric: today → target                                   | Min | Reviewer                  |
| ----------------------------------------- | --------------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- | --- | ------------------------- |
| **R2.1** Inlet                            | Document value in, Castr document out         | F29a, F29b; R1.1                 | `CG/castr/inlet.ts`                                                                                                                              | Malformed document gives a located rejection                                                                                      | `vt code-generation/castr/inlet` passes                                                                                                          | Modules calling Castr: 0 → 1                             | 12  | architecture-expert-fred  |
| **R2.2** Types                            | `api-paths-types.ts`                          | F TypeScript; R2.1               | `CG/castr/types-module.ts`; deletes `TG/openapi-ts/`                                                                                             | Five aliases expected, none exist                                                                                                 | `vt code-generation/castr/types-module` and `vt code-generation/typegen/mcp-tools/generated-runtime` pass                                        | `openapi-typescript` imports: 1 → 0                      | 15  | type-expert               |
| **R2.3** Zod module                       | Generated schemas                             | F Zod; R2.1                      | `CG/castr/zod-module.ts`, `CG/zodgen.ts`, `src/zod.ts`; deletes `CG/zodgen-core.ts`                                                              | Lookup by operation and status fails                                                                                              | Every v1 JSON response resolves; no `z.unknown()` unless the source schema is empty                                                              | Replace calls in `zodgen-core.ts`: 7 → 0                 | 15  | type-expert               |
| **R2.4** Consumers leave the former names | SDK call sites                                | R1.5; R2.3's export shape        | 5 source and 3 test files under `SDK`                                                                                                            | `rawCurriculumSchemas.X` does not compile on v1                                                                                   | SDK type-check clean; its tests pass                                                                                                             | Names used as schemas: 11 → 0                            | 15  | code-expert               |
| **R2.5** Request map                      | `request-parameter-map.ts`                    | F31; R2.1                        | `TG/validation/emit-request-validator-map.ts` and test; deletes `CG/adapter/`                                                                    | Emitted module contains schema text                                                                                               | Module holds imports and keys only; request-validator tests pass                                                                                 | `.default(` in output: 12 → 0                            | 12  | code-expert               |
| **R2.6** Response map                     | `response-map.ts`                             | R2.3; F JSON Schema              | `TG/response-map/`, `TG/validation/cross-validate*`                                                                                              | Entry set compared with an independent walk of `V1`                                                                               | `vt code-generation/typegen/response-map` passes; sets equal                                                                                     | Files here importing `openapi3-ts`: counted at start → 0 | 18  | code-expert               |
| **R2.7** Operations                       | `PATH_OPERATIONS`, `OPERATIONS_BY_ID`         | F endpoints                      | `TG/operations/`                                                                                                                                 | Set compared with the independent walk                                                                                            | 32 of 32 operations equal                                                                                                                        | 4 source files → Castr-fed                               | 15  | code-expert               |
| **R2.8** Paths and parameters             | `path-parameters.ts`                          | F endpoints                      | `TG/parameters/`, `TG/paths/`, `TG/schema/`, `CG/typegen-*.ts`                                                                                   | Path-level parameter missing from output                                                                                          | Tests pass; `schemaBase` and the two generated JSON copies (`CG/codegen-core.ts:68-69`, with the integrator) gone                                | `schemaBase` re-exports in the SDK: 2 files → 0          | 18  | code-expert               |
| **R2.9** MCP parameter data               | Reading parameters                            | F endpoints                      | `TG/mcp-tools/mcp-tool-generator.ts`, `test-helpers/schema-cache-reader.ts`, `parts/param-{introspection,utils,constraints,metadata}.ts`         | Path-level parameter missing from a tool; an unskipped operation with a body, header or cookie input must fail generation by name | Tests for those files pass; tool count agrees with `SKIPPED_PATHS`                                                                               | `openapi3-ts` imports here: 4 → 0                        | 18  | mcp-expert                |
| **R2.10** MCP input schemas               | Wrapping Castr's schemas; coercion stays here | R2.9's data shape; F JSON Schema | `parts/{emit-schema,emit-input-schema,build-zod-type,build-json-schema-property,year-normalisation}.ts`                                          | A call that omits every optional parameter reaches the client; `"5"` must parse where the schema is numeric                       | Those tests and `meta-examples-roundtrip` pass; `&quot;` absent                                                                                  | Hand-built schema builders: 2 → 0                        | 18  | mcp-expert                |
| **R2.11** MCP outputs and stubs           | Output schema, samples, wording               | R2.9's shape; R2.6               | `response-schema.ts`, `schema-sample-core.ts`, `stub-modules.ts`, `parts/{emit-index,emit-index-helpers,tool-description,generate-tool-file}.ts` | Sample for a 302-only operation                                                                                                   | `vt code-generation/typegen/mcp-tools` passes                                                                                                    | `openapi3-ts` imports here: 6 → 0                        | 18  | mcp-expert                |
| **R2.12** Decoration and selection        | Policy on Castr's model                       | F30b; R2.1                       | `CG/schema-separation-*`, `CG/schema-enhancement-404*`, `CG/apply-deferred-paths*`, `CG/excluded-paths.ts`                                       | On v1, name matching decorates nothing                                                                                            | `oakUrl` present for the chosen operations and null for threads; an unknown operation is an error                                                | Operations decorated on v1: 0 → the chosen list          | 18  | architecture-expert-betty |
| **R2.13** Admission                       | Only door for the document                    | R2.1                             | `CG/codegen.ts`, `CG/schema-{cache,validator,status-guard}*`                                                                                     | Value stays `unknown` up to Castr                                                                                                 | `validateOpenApiDocument` gone; the document's address in the SDK (`SDK/config/index.ts:13`) gone or fed from one place; schema-cache tests pass | Hand-written structural guards: 1 file of 171 lines → 0  | 12  | code-expert               |

**Notes**

- **R2.4.** Address by operation and status. Keeping the old names as aliases would be a bridge.
- **R2.10.** The generated transform writes `undefined` for each omitted key today (`parts/emit-schema.ts:213`), which `.exactOptional()` refuses: it must leave the key out. Description and examples sit inside the coercion wrapper, or conversion drops them. Register the strict object, not its shape.
- **Served schemas.** The MCP SDK accepts only Zod and converts it itself, so what a client sees is its conversion of Castr's Zod. Castr's JSON Schema feeds OCE's descriptors, response map and error text. R2.10 and R3.1 compare serialised `tools/list` before and after and name every difference.
- **R2.11.** No generated tool serves an `outputSchema` today, and 19 of v1's 31 operations with a 200 return an array, which the installed SDK leaves out of the list. OCE's own plan `mcp-output-contracts-implementation` wraps the payload in an envelope; Castr's response Zod is the payload inside it. Never register a raw response schema.
- **R2.12** moves both check-restricted paths from `DEFERRED_PATHS` to `SKIPPED_PATHS`: Castr can process them, and serving them waits for OCE's ticket MCP-215. Otherwise the POST becomes a tool that cannot send its body.
- **R2.12.** Choosing which operations get `oakUrl` restates present policy. `KeywordsResponseSchema` is excluded and two thread schemas are null (`schema-separation-decorators.ts`).
- **R2.6 to R2.11.** If a first run shows more than one concept failing, split there.

##### Wave R3: the whole

| ID, outcome                                                                                                   | Boundary                | Waits for             | Owns                                             | Failing test first                                                                                     | Done when                                                                                                                                           | Metric: today → target                 | Min          | Reviewer                 |
| ------------------------------------------------------------------------------------------------------------- | ----------------------- | --------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ------------ | ------------------------ |
| **R3.1** Every workspace is run                                                                               | OCE's own configuration | All R2 merged in `RH` | `RH` branch `rehearsal`, as integrator           | R1.2's failure list                                                                                    | `pnpm exec turbo run sdk-codegen build type-check lint test test:e2e --continue --cache=local:rw` has run and each failure is listed with its owner | Failures without an owner: unknown → 0 | 12           | code-expert              |
| **R3.1n** A placeholder: one unit is written for each cause, under 20 minutes; the last reruns R3.1's command | R3.1                    | That cause's owner    | That patch's files                               | The failing task                                                                                       | The task passes; at the last, the whole command exits 0                                                                                             | Failing tasks: R3.1's count → 0        | written then | by file                  |
| **R3.2** Old and new validators                                                                               | Real responses          | R1.6, R2.3, R1.2      | `N/tests-consumer/compare-validators.ts`         | A planted wrong `const` must show                                                                      | Every difference is named and explained                                                                                                             | Unexplained differences: unknown → 0   | 15           | test-expert              |
| **R3.4** Deterministic, lint-clean output                                                                     | Output text             | R3.1                  | None                                             | None                                                                                                   | Generate, commit locally, generate again; `git diff --exit-code` exits 0                                                                            | Differing files: unknown → 0           | 8            | config-expert            |
| **R3.5** Only Castr reads the document                                                                        | Test D4 of lane O       | R3.1                  | `N/tests-consumer/equivalent-document.*`         | Today path-level parameters are lost, and a second document with other descriptions changes the output | D4 and D5 both hold on every generated file                                                                                                         | Differing files: unknown → 0           | 15           | architecture-expert-fred |
| **R3.6** Report                                                                                               | What O may rely on      | R3.1–R3.5             | `C/.agent/analysis-and-reports/oce-rehearsal.md` | None                                                                                                   | 14 rows, each with a command and result                                                                                                             | Rows met: 0 → 14                       | 10           | assumptions-expert       |

- **R3.2.** Expect two kinds of difference. The old validators wrote `const` as a plain string at 81 places and inserted `default` at 12 (`castr-course.md`, counted on v0). A response that breaks a constant goes to the owner.
- **After lane X**, re-run R3.1 and R3.4 only.

##### Running earlier against a partial Castr

| Part             | Earliest         | Fault it finds early                      |
| ---------------- | ---------------- | ----------------------------------------- |
| R1.1, R1.2, R1.5 | Now              | v1 faults that are not Castr's            |
| R1.3             | P, one operation | Status keys typed as `never`              |
| R1.4             | First F units    | Lost static nesting                       |
| R2.12's question | P5f, before A    | Whether the model can be decorated at all |
| R2.2, R2.3, R2.5 | After F4         | Gaps in exports and addressing            |

##### Steps back

| After | Question                                                    | What each answer changes                                                                                                                |
| ----- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| R1    | Which failures come from v1 alone?                          | Many: give the list to OCE's v1 move and exclude it from R. None: the stand-in is faithful                                              |
| R2    | Did any patch need something Castr does not export?         | Yes: one request to the owning lane; a change to the approved surface goes in its own small version, approved before X. No: X may start |
| R3    | Would we cut over on this evidence if OCE were on v1 today? | No: name the row and return it to F. Yes: M and O use the patches                                                                       |

---

### Lane M: Move

#### Verdict on the rules lane

**Nearly empty, on two conditions.**

1. Lane S must apply OCE's real rules, including the package boundary rules the November probe left out.
2. The rules must also cover travelling test code. The probe ran over `lib/src` only. `lib/tests-picture` has 126 files and has never been measured.

The probe's 769 findings sit in code lane X deletes, so they are not M's work. What remains is one drift check (M1.1). S01 starts the new workspace on Vitest 5 and tsup 9, which leaves M1.2 only Node `24.x || 26.x`.

##### Wave M1: prove in place

| ID, outcome                                     | Boundary                                          | Waits for                     | Owns                                                | Failing test first                        | Done when                                                                                   | Metric: today → target                                     | Min | Reviewer                   |
| ----------------------------------------------- | ------------------------------------------------- | ----------------------------- | --------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | --- | -------------------------- |
| **M1.1** Rules hold                             | OCE's current plugin over everything that travels | Picture part: now. Core: S    | None; findings go to the owner of the code          | A planted `throw` must be reported        | ESLint with the probe's configuration over `N` and the picture reports 0                    | `lib/src` 769; picture unmeasured → 0                      | 12  | config-expert              |
| **M1.2** Versions                               | Toolchain only                                    | S                             | `N/package.json`                                    | None                                      | `N`'s tests pass on OCE's ranges: TypeScript ^6.0.3, Zod ^4.4.3, Vitest ^5.0.5, tsup ^9.0.0 | Castr is on Vitest ^4.1.12, tsup ^8.5.1, Node 24.x → OCE's | 10  | config-expert              |
| **M1.3** Specification survives OCE's formatter | Exact bytes                                       | **A4a, and A4b waits for it** | None                                                | None                                      | OCE's Prettier and markdownlint leave a copy in `RH` unchanged                              | Unknown → 0 bytes changed                                  | 6   | docs-adr-expert            |
| **M1.4** What travels                           | One verdict for each tracked path                 | X                             | `C/.agent/analysis-and-reports/move-manifest.csv`   | A path with no verdict fails              | Every line of `git ls-files` has one verdict                                                | 0 → 100%                                                   | 12  | architecture-expert-barney |
| **M1.5** History                                | Commits of travelling paths                       | M1.4                          | Throwaway clone                                     | None                                      | `git filter-repo` with the manifest's paths; the secrets scan finds nothing                 | Unknown → 0 findings                                       | 10  | security-expert            |
| **M1.6** Trial placement                        | OCE's gates on the moved shape                    | R3.1; M1.4                    | `RH`: `packages/core/castr*` and registration files | `knip` reports the unregistered workspace | `pnpm knip:gate`, `pnpm depcruise` and `pnpm repo-validators:check` pass in `RH`            | Failing gates: unknown → 0                                 | 18  | architecture-expert-fred   |

**M1.3 is urgent.** The approval record covers exact bytes. If OCE's formatter changes them after approval, the owner must approve again.

**Placement: `packages/core/`.**

- Core packages may depend on each other. ADR-041 forbids library-to-library back-edges, and Castr is several linked units.
- `sdk-codegen` may import core, and the adapter being replaced already lives there.
- Packages take the `@oaknational/` scope, which ADR-041 requires for imports between workspaces.
- `validate-boundaries` has no inventory for core. The edits are `pnpm-workspace.yaml`, `knip.config.ts`, and the design-system forbidden list in `packages/core/oak-eslint/src/rules/boundary.ts`.

| Travels                                                                                                                | Stays                                                 |
| ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| New core, its tests and `N/tests-consumer`                                                                             | Old core, already deleted by X                        |
| Picture, corpus, example library, provenance validator; the Zod fixtures with their sample values, for lane Z's reader | Castr's `.agent` estate and the rest of `agent-tools` |
| Specification and its approval check                                                                                   | Records that restate the destination                  |
| `ATTRIBUTION.md`, `docs/THIRD_PARTY_NOTICES.md`, `docs/third-party-licences`                                           | Old ADRs, readable in the archived repository         |

**History.** Bring the filtered history of travelling paths with a merge commit; OCE's merge tool always uses that method. This keeps the new code's history without the clutter the owner wrote off.

##### Wave M2: OCE's texts made true (one pull request, may land as soon as A is approved)

| ID, outcome             | Boundary                   | Owns in OCE                                                                                                                                              | Done when                                                                                                     | Metric: today → target           | Min | Reviewer           |
| ----------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------- | --- | ------------------ |
| **M2.1** Integrity text | The contract with Castr    | `docs/architecture/oce-integrity-and-castr.md`                                                                                                           | Names the approved version, 3.2.1, settled defaults and unknown keys, and the struck extractability condition | Stale statements: at least 5 → 0 | 15  | docs-adr-expert    |
| **M2.2** Decisions      | ADRs                       | ADR-108, ADR-055                                                                                                                                         | Dated amendments: no generic-pipeline prerequisite; the real adapter interface; end of the Zod 3 boundary     | 2 → 0                            | 12  | docs-adr-expert    |
| **M2.3** Plans          | The two sketches           | `oce-castr-integration-profile.plan.md`, `oce-castr-generator-replacement.plan.md`                                                                       | `validate-plan-corpus` passes; todos match M and O                                                            | 2 → 0                            | 12  | assumptions-expert |
| **M2.4** Pointers       | Everything that repeats it | `docs/architecture/openapi-pipeline.md`, `oce-architecture.md`, the adapter README, the fixture pack README, `oak-source-integration-workspaces.plan.md` | Nothing calls the specification a draft, or plans a submodule                                                 | 5 files → 0                      | 12  | docs-adr-expert    |

- **Common fields.** Waits for A. The failing test is a search for `v0.4.1`, `awaiting`, `submodule` and `3.2.0` in the owned files. Done also needs `pnpm check:docs` to pass.
- **Contents.** These texts describe Castr only; nothing private goes in.

##### Wave M3: the move (one pull request)

| ID, outcome                      | Boundary                                | Owns in OCE                                                                                                    | Failing test first             | Done when                                              | Metric: today → target                  | Min | Reviewer                 |
| -------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------ | --------------------------------------- | --- | ------------------------ |
| **M3.1** Code arrives            | Filtered history and manifests          | `packages/core/castr*`                                                                                         | Workspace filter finds nothing | `pnpm --filter './packages/core/castr*' test` passes   | Castr workspaces in OCE: 0 → S's number | 15  | architecture-expert-fred |
| **M3.2** Registration            | Workspace list, unused code, boundaries | `pnpm-workspace.yaml`, `knip.config.ts`, `boundary.ts`                                                         | `pnpm knip:gate` fails         | It passes, and so does `repo-validators:check`         | From M1.6 → 0 failing                   | 10  | config-expert            |
| **M3.3** Specification and check | Change control                          | `docs/architecture/castr/SPECIFICATION.md`; `agent-tools/src/validators/specification-approval/`; root scripts | One changed byte fails         | Check passes and runs in CI                            | In OCE: 0 → 1                           | 15  | config-expert            |
| **M3.4** Shared result type      | One implementation, not two             | Castr's result module and its imports                                                                          | Type-check after deletion      | Castr uses `@oaknational/result`; its own copy is gone | Copies: 2 → 1                           | 12  | type-expert              |
| **M3.5** Notices and provenance  | Licences                                | Notices, the corpus provenance check                                                                           | A changed fixture fails        | Provenance check passes                                | In OCE: 0 → 1                           | 10  | docs-adr-expert          |

- **Waits for:** M1, M2, T, and the owner's 18 November conditions. M3.1 goes first, then the rest in parallel.
- **M3.4** is an import change only if S copies the names and shape of `packages/core/result/src/index.ts`.
- **Afterwards** Castr's repository changes only to point to OCE. Archiving it is the owner's act.

##### Steps back

| After | Question                                                | What each answer changes                                                                  |
| ----- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| M1    | Does anything fail only because of where the code sits? | Yes: fix it in Castr and re-run. No: book OCE's queue                                     |
| M2    | Can a new reader plan from OCE's texts alone?           | No: correct that text first. Yes: M3 may start                                            |
| M3    | Is Castr green in OCE with no consumer yet?             | No: fix in OCE; the old repository takes no more code. Yes: ask the owner about archiving |

---

### Lane O: Cutover

#### The test: "OCE has no other source of OpenAPI functionality except via Castr"

It passes when all five parts pass.

| Part                             | Definition                                                                                                                                                                                                                                                                                                | Value today                                                                              |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **D1** Dependencies              | Outside Castr's workspaces, no manifest declares `openapi-zod-client`, its adapter, `openapi-typescript`, `openapi3-ts`, `openapi-types`, `@apidevtools/*`, `@redocly/*`, `@scalar/*`, `@zodios/*`, `swagger-*` or `@asteasolutions/zod-to-openapi`. None is in the lockfile unless Castr alone brings it | **6 declarations in 2 manifests; 12 such packages in the lockfile**, plus `zod@3.25.76`  |
| **D2** Imports                   | No file outside Castr imports from that list                                                                                                                                                                                                                                                              | **82 files, 53 of them not tests**                                                       |
| **D3** One door                  | Only the admission module and the CI drift check name the document's files or address. In the admission module its type is `unknown`, it goes whole to Castr, and no guard narrows it. No generated file holds a copy                                                                                     | **Fails**: `schema-validator.ts` narrows it, and `schemaBase` publishes a whole copy     |
| **D4** Same meaning, same output | Feed `V1`, and a copy with operation parameters moved to the path item and a parameter, a response and a body given by `$ref`. Every generated file is identical                                                                                                                                          | **Fails by reading**: `mcp-tool-generator.ts` reads only `operation.parameters`. Not run |
| **D5** One source                | Give Castr document A, and every other code path a document B with other descriptions, enums, statuses and operation IDs. Every generated file must follow A                                                                                                                                              | **Fails by reading**; not run                                                            |

**Allowed, and why**

- `openapi-fetch` and its helper types stay, by SPEC-C-1.
- The drift check compares whole documents and reads no structure (`agent-tools/src/ci/ci-schema-drift-eval.ts`).
- The base address in the SDK's configuration is an address, not a reader.

D5 matters most. D1 to D3 look for known names, D4 catches a reader that misreads, and D5 catches a reader nobody listed.

##### Wave O0: may start before OCE's v1 move

| ID, outcome                                                     | Boundary                       | Waits for        | Owns                                                                                        | Failing test first                            | Done when                                                                             | Metric: today → target                       | Min | Reviewer    |
| --------------------------------------------------------------- | ------------------------------ | ---------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------- | --- | ----------- |
| **O0.1** Generators that never used the document stop taking it | Search, admin, observability   | OCE's queue only | Those three `TG` folders, `TG/schema-input.ts`, their tests; integrator drops the arguments | Call without a document does not compile      | `vt` on the three folders passes; generated files unchanged by `git diff --exit-code` | `openapi3-ts` files in those folders: 16 → 0 | 15  | code-expert |
| **O0.2** Write D1–D5 as a program                               | The instrument; not landed yet | R3.5             | `agent-tools/src/validators/openapi-single-source/`                                         | Fixtures with one planted fault for each part | Reports today's values above                                                          | Parts measured: 0 → 5                        | 18  | test-expert |

O0.1 needs no Castr and is useful alone: those generators only check that `openapi` is a non-empty string.

##### Wave O1: after OCE's v1 move and M3

| ID, outcome                                  | Boundary                             | Owns       | Done when                                                        | Metric: today → target                     | Min | Reviewer           |
| -------------------------------------------- | ------------------------------------ | ---------- | ---------------------------------------------------------------- | ------------------------------------------ | --- | ------------------ |
| **O1.1** Rehearse again without the stand-in | Difference between R and the real v1 | `RH`       | R3.1's command runs on current `main`; conflicts listed by patch | Patches that still apply: unknown → listed | 15  | assumptions-expert |
| **O1.2** Compare validators again            | Real old validators against new      | Recordings | R3.2 repeats with no unexplained difference                      | Unknown → 0                                | 10  | test-expert        |

The failing test for both is the R3 result, which may no longer hold.

##### Wave O2: author in parallel, land in this order

Each row ports one or more R2 patches and keeps their owned files, failing test and estimate. **Each port is its own sub-plan of 10 to 15 minutes**; the pull request groups them. "Done when" is the R2 row's command on OCE's branch, then `pnpm check` by the integrator.

| Pull request | Story                                                                              | Ports        | Waits for  | D2 files or D1 entries removed               | Reviewer                 |
| ------------ | ---------------------------------------------------------------------------------- | ------------ | ---------- | -------------------------------------------- | ------------------------ |
| **O2.1**     | Client types come from Castr; `openapi-typescript` and its post-processing go      | R2.1, R2.2   | O1         | `openapi-typescript` out                     | type-expert              |
| **O2.2**     | Zod schemas come from Castr; call sites use operation and status                   | R2.3, R2.4   | O2.1       | `zodgen-core.ts` and its tests               | type-expert              |
| **O2.3**     | Request map comes from Castr; the adapter workspace goes; one audit finding closes | R2.5         | O2.2       | Adapter, `openapi-zod-client`, `zod@3.25.76` | security-expert          |
| **O2.4**     | Response map comes from Castr                                                      | R2.6         | O2.2       | `TG/response-map`                            | code-expert              |
| **O2.5**     | Operations, paths and parameters come from Castr                                   | R2.7, R2.8   | O2.1       | `schemaBase`                                 | code-expert              |
| **O2.6**     | MCP inputs are assembled from Castr; coercion stays in OCE                         | R2.9, R2.10  | O2.5       | Parameter readers                            | mcp-expert               |
| **O2.7**     | MCP outputs and stubs are assembled from Castr                                     | R2.11        | O2.4, O2.6 | Response readers                             | mcp-expert               |
| **O2.8**     | Decoration moves to the model, the document gets one door, `openapi3-ts` goes      | R2.12, R2.13 | All above  | Last of D1 and D2                            | architecture-expert-fred |

**Notes**

- **O2.2.** If OCE's v1 move already replaced the 11 names, R2.4 is dropped.
- **O2.3.** Delete `packages/core/openapi-zod-client-adapter`. Edit `pnpm-workspace.yaml:13`, `knip.config.ts:271`, `boundary.ts:509`, and the accepted-finding text in `docs/engineering/build-system.md`. Done when `zod@3` is absent from the lockfile and `pnpm audit` no longer reports the finding that text accepts.
- **O2.7** lands with or after the served output schemas of OCE's `mcp-output-contracts-implementation` plan, and O3.3's acceptance names them.
- **O2.6.** The test that coercion stays: `"5"` is accepted by the tool and refused by Castr's own schema.
- **Decoration order.** Until O2.8 the decorated document feeds both Castr and the remaining old readers. Each output has one generator at every step, so nothing is bridged.
- **Fuller review** for O2.1 and O2.8: two architecture reviewers.

##### Wave O3: close

| ID, outcome                     | Boundary                    | Waits for  | Owns                                                          | Failing test first      | Done when                                                        | Metric: today → target    | Min | Reviewer                 |
| ------------------------------- | --------------------------- | ---------- | ------------------------------------------------------------- | ----------------------- | ---------------------------------------------------------------- | ------------------------- | --- | ------------------------ |
| **O3.1** The check is on        | D1–D5 required in CI        | O2.8, O0.2 | Root scripts; `repo-validators:check`                         | Planted import fails CI | Check passes at 0 and blocks                                     | Parts passing: 0 of 5 → 5 | 12  | config-expert            |
| **O3.2** Latest Zod 4           | SPEC-C-1 part 2's condition | O2.8       | Manifests, lockfile                                           | `pnpm outdated -r zod`  | Latest Zod 4 older than 24 hours everywhere; tests pass          | Locked 4.6.7 → latest     | 10  | config-expert            |
| **O3.3** Acceptance and records | SPEC-C-1 part 2             | O3.1, O3.2 | ADR-055, ADR-108, `openapi-pipeline.md`, the replacement plan | None                    | Build, type-check and tests pass; 14 rows recorded with commands | Rows met: 0 → 14          | 15  | release-readiness-expert |

##### Steps back

| After                | Question                                                                                 | What each answer changes                                  |
| -------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| O0                   | Does D5 find a reader our file list missed?                                              | Yes: add it to an O2 row. No: the list stands             |
| O1                   | Has OCE's v1 move already done any of this?                                              | Yes: drop those units. No: land as drafted                |
| O2, after each merge | Did served behaviour change in a way nobody predicted?                                   | Yes: stop the queue, add a fixture, fix forward. No: next |
| O3                   | If Oak adds a valid field type tomorrow, is `pnpm sdk-codegen` then `pnpm build` enough? | No: that is a Castr gap. Yes: done                        |

---

### The 14 capability rows

| Row                   | Proved in R          | Landed in O |
| --------------------- | -------------------- | ----------- |
| 1 Document as a value | R2.1, R2.13          | O2.1, O2.8  |
| 2 TypeScript module   | R1.3, R2.2           | O2.1        |
| 3 Root names          | R2.2, aliases in OCE | O2.1        |
| 4 Zod by component    | R1.4, R2.3           | O2.2        |
| 5 Zod by operation    | R2.3, R2.6           | O2.2, O2.4  |
| 6 Inline names        | R1.5, R2.4           | O2.2        |
| 7 Endpoint data       | R2.7, R2.8, R2.9     | O2.5, O2.6  |
| 8 Embeddable schemas  | R2.5, R2.10          | O2.3, O2.6  |
| 9 JSON Schema         | F33, R2.6, R2.11     | O2.4, O2.7  |
| 10 Annotations        | R2.10                | O2.6        |
| 11 Constructs         | R2.3, R3.2           | O2.2        |
| 12 302 and bodies     | R1.3, R2.11          | O2.1, O2.7  |
| 13 Determinism        | R3.4                 | O3.3        |
| 14 Public model types | R2.12                | O2.8        |

---

## Part D. Carried from the plans this one replaced

This plan replaced four plans on 18 December 2026. They are in the archive, and what they say of order, of open todos
and of "what is next" is superseded. This part carries what the [course](../archive/castr-course.md) held that still
binds: the owner's words, and what travels at the move.

### The owner's words, from the course

Text in quotation marks is the owner's, or the words of the decision card the owner chose where the row says so. The
rest is the course's account of it.

| Date              | Words or ruling                                                                                                                                                                                                                                                                                                       | What they settled                                                                                                                                     |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 21 September 2026 | "Before we go further we stop, and we define a destination, and we compare it to where we are, and we plot a course, not a course to justify sunk cost, and course to a better place, useful functionality, and excellence in engineering and software design and architecture."                                      | The specification is the destination                                                                                                                  |
| 21 September 2026 | "land it frozen"                                                                                                                                                                                                                                                                                                      | Pull request 109. The course's working rule from it, that nothing more goes into the present writer code, is the agent's wording                      |
| 21 September 2026 | Ruling, as the course tells it                                                                                                                                                                                                                                                                                        | Every dirty worktree, every orphaned branch and the thirteen open pull requests of that day were written off                                          |
| 21 September 2026 | Ruling, as the course tells it                                                                                                                                                                                                                                                                                        | Agents merge green-and-clean pull requests                                                                                                            |
| 21 September 2026 | Ruling, as the course tells it                                                                                                                                                                                                                                                                                        | The `allOf` sites of Oak's document that accept no value are fixed in the document at source; Castr reports each and never guesses intent (SPEC-PR-7) |
| 1 November 2026   | "run your analysis on the code as-is"; "dependencies, then rules"                                                                                                                                                                                                                                                     | The lint probe, and its place in the order                                                                                                            |
| 2 November 2026   | "I approve draft 0.5.0 , if we need to review and change it later that is fine."                                                                                                                                                                                                                                      | Specification 0.5.0                                                                                                                                   |
| 2 November 2026   | "In each case take the default"                                                                                                                                                                                                                                                                                       | Cards 17 to 20 of the ratification                                                                                                                    |
| 2 November 2026   | "I approve 0.5.1"                                                                                                                                                                                                                                                                                                     | Specification 0.5.1                                                                                                                                   |
| 2 November 2026   | Card: "Measure without making decisions, drop the thresholds, we figure out what we have, then we reflect on it"                                                                                                                                                                                                      | The measure decides nothing                                                                                                                           |
| 2 November 2026   | Card: "After MEASURE, scoped"                                                                                                                                                                                                                                                                                         | No dependency pass on code that is archived                                                                                                           |
| 2 November 2026   | Card: "At move the OCE rules will apply, the point of applying them early is to fix issues in isolation before moving"                                                                                                                                                                                                | OCE's lint rules apply here to the code that travels; the reading confirmed by card, "Yes, as read"                                                   |
| 2 November 2026   | Card: "Patch import-x"                                                                                                                                                                                                                                                                                                | The patch that goes once its consumer declares the patched major                                                                                      |
| 18 November 2026  | "I approve version 0.5.2"                                                                                                                                                                                                                                                                                             | Specification 0.5.2                                                                                                                                   |
| 18 November 2026  | "I don't want to move the code until we have defined what working and working well looks like, what correctness means, and explored if we can reach that state in isolation. Moving broken code into another repo seems like it can only cause further problems"                                                      | Nothing moves until both are done                                                                                                                     |
| 18 November 2026  | "I mean make the Castr code in Castr as correct as we can, and working with Oak documents (specifically the latest v1 open api spec for the curriculum api) and a variety of other examples specs, which I assume corresponds to the example input library. Are there any tensions or inconsistencies in my request?" | What "in isolation" means                                                                                                                             |
| 18 November 2026  | Card: "As the specification says (Recommended)"                                                                                                                                                                                                                                                                       | Correct includes how the code is built, SPEC-AR-1 and SPEC-AR-3; the model is redesigned by an approved amendment (SPEC-N-1) before it changes        |
| 18 November 2026  | Card: "Oak documents pass here first (Recommended)"                                                                                                                                                                                                                                                                   | SPEC-C-1's first acceptance part passes here, on Oak's latest v1 document, before the move                                                            |
| 19 November 2026  | "Drop v0, latest v1 only"                                                                                                                                                                                                                                                                                             | The corpus is Oak's v1 document                                                                                                                       |
| 20 November 2026  | "What I want is to not have to rework Castr if Oak adds an additional, valid field type to their spec"                                                                                                                                                                                                                | Every valid construct is converted exactly; a refusal is for an invalid document or an exclusion the owner approves                                   |
| 20 November 2026  | "3.1 and 3.2"                                                                                                                                                                                                                                                                                                         | Both OpenAPI versions must be complete                                                                                                                |
| 20 November 2026  | "I approve 0.6.0"                                                                                                                                                                                                                                                                                                     | Specification 0.6.0                                                                                                                                   |

The owner also approved rewriting the passages of `principles.md`, `requirements.md`, `IDENTITY.md` and the input-output
pair rule that contradict the specification, each shown to the owner before it merges. X4.5 does that work.

### MOVE: what travels, as the course stated it

This is a dated record, word for word from the course as it stood on 22 November 2026. Where it and lane M differ, lane M's
table "Travels / Stays" and M1.4's manifest govern. In it, "the course plan" is the archived course.

> The specification, the course plan, the review record, the engineering doctrine Castr
> needs that the new repository lacks, and the product code with its history, made correct
> here first (the reflection, 18 November 2026). The corpus and the example library travel
> with their provenance validator, `ATTRIBUTION.md` and `docs/THIRD_PARTY_NOTICES.md`, and so
> does [the example-input library plan](example-input-library.md) with its survey while any
> of its todos is open. Every other
> statement of Castr's destination, fidelity contract or capability list (the review record
> lists them) is left behind or rewritten to state the specification's position, once, in
> the new repository. The owner approved rewriting the contradicting passages of
> `principles.md`, `requirements.md`, `IDENTITY.md` and the input-output pair rule as part
> of this work, each shown to the owner before it merges.

### Where the rest is

These rulings and limits are only in the other archived plans and the thread record. Read them there before work they
touch.

| Where                                                                                               | What it holds                                                                                                                                                                                                                                                                                                                     |
| --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [The next steps after 0.8.0](../archive/after-0.8.0-next-steps.md), "Start here in a fresh session" | The owner, 21 and 22 November 2026: one seat per repository, and OCE's copies of the cognitive skills and not the local ones                                                                                                                                                                                                      |
| The same, "The reframing of 23 November 2026"                                                       | The owner, 23 November 2026: build for OCE as it should work; a wait on the owner exists only once the owner has been asked by a blocking question; pull requests in Castr through the owner's sign-in. Also the limit of the Zod target on a property named `__proto__`, and the candidate reading of closure across composition |
| The same, N4                                                                                        | The owner, 22 November 2026, on where numbers text is written: "Whatever is best for strict correctness"                                                                                                                                                                                                                          |
| The same, "Order, and whose it is" and N0                                                           | The owner's answers on the order of the amendment's parts                                                                                                                                                                                                                                                                         |
| [The model's design](../archive/model-design.md), its frontmatter and its frame                     | The owner, 24 November 2026: the direction to plan SPEC-N-1, and the frame, whose authority is `AGENT.md`                                                                                                                                                                                                                         |
| The same, "The cases the design must hold" and, under "The steps", "The limit"                      | The cases, and the limit on reworking the structure that lane P's step back after P-3 applies                                                                                                                                                                                                                                     |
| [The loop review](../archive/proof-programme-loop-review.md)                                        | The owner's commission of 24 August 2026; its work is complete                                                                                                                                                                                                                                                                    |
| [The correction thread](../../memory/operational/threads/castr-correction.next-session.md)          | The owner's numbered decisions, and the answers of 25 November 2026 on the model                                                                                                                                                                                                                                                  |
