---
title: Example-input library — a wide variety of pinned input documents
status: paused
lane: active
created: 2026-09-25
last_updated: 2026-12-19
owner_directive: >-
  Owner, 2026-09-25: "We also need a wide variety of example input schemas to
  test against"; "If the openapi-ts test suits is suitable and appropriately
  licensed then I have no problem using it, the fixtures anyway, not the tests
  themselves as our target behaviour may be different"; and, asked how to carry
  it, the owner chose to plan it as its own slice.
todos:
  - id: EC-0
    content: ATTRIBUTION.md at the repository root (source authors by name with public references) and docs/THIRD_PARTY_NOTICES.md (licence texts) are created, covering the OpenAPI Initiative examples already in lib/examples/openapi (unchanged files at their commit, modified files marked) and the Oak documents; the examples fetcher and its README instruction are retired; where the course's MOVE leg has not yet run, its section names the corpus, the library, their validator, both files, and this plan with its survey while any of its todos is open
    status: completed
    depends_on: []
  - id: EC-1
    content: The pin record's shape for many sources (repository kind, json and yaml, openapi and fragment kinds, a library directory beside the corpus with one source directory each, a notice per entry, the summary line), proved by the first pinned source, openapi-typescript's fixture files (MIT)
    status: completed
    depends_on: [EC-0]
  - id: EC-2
    content: hey-api/openapi-ts specs/3.0.x and specs/3.1.x pinned under the provenance rules, invalid/ included (MIT)
    status: completed
    depends_on: [EC-1]
  - id: EC-3
    content: readmeio/oas examples pinned under the provenance rules, JSON serialisation only (MIT and Apache 2.0 notices; train-travel and the third-party-owned documents left out)
    status: completed
    depends_on: [EC-1]
  - id: C2-GATE
    content: "Work on SPEC-C-2 begins: the course plan names its legs. The library's JSON Schema tranches wait for this (owner's decision card, 18 November 2026: 'The JSON Schema documents wait for the second capability')"
    status: pending
    depends_on: []
  - id: EC-4
    content: JSON-Schema-Test-Suite tests/draft7 and tests/draft2020-12 files pinned whole with the json-schema-test-suite kind (MIT); files that reference the suite's own server left out; waits for SPEC-C-2 (owner, 18 November 2026)
    status: pending
    depends_on: [EC-1, C2-GATE]
  - id: EC-5
    content: SchemaStore schemas declaring 2020-12 pinned with the json-schema kind (Apache 2.0); waits for SPEC-C-2 (owner, 18 November 2026)
    status: pending
    depends_on: [EC-1, C2-GATE]
  - id: EC-6
    content: learn.openapis.org's two OpenAPI 3.2 examples pinned, YAML as the source (CC BY 4.0)
    status: completed
    depends_on: [EC-1]
  - id: EC-7
    content: The OpenAPI Initiative 3.1 and 3.2 meta-schemas, every schema document in src/schemas/validation at each branch commit (four on the day, schema, schema-base, dialect and meta), pinned with the json-schema kind (Apache 2.0); waits for SPEC-C-2 with EC-5
    status: pending
    depends_on: [EC-5]
---

# Example-input library

## Goal

Castr holds a wide, pinned and licensed library of input documents beyond Oak's v1
document and its hand-made fixtures: real-world OpenAPI 3.0, 3.1 and 3.2 documents,
feature-named edge cases, and JSON Schema draft-07 and 2020-12 documents. Every document
is the bytes its pin record names, with its source, commit, licence and notice recorded,
and the corpus validator recomputes all of it on every run. The library is not a corpus in
the specification's sense: a corpus is the documents a capability is proved against, and
these are a capability's corpus only when the owner names them in the specification. Until
then nothing reads them but the validator: the Oak v1 document remains SPEC-C-1's corpus, and
this plan puts about 460 files into the repository with no reader. That is what the owner
asked for, documents to test against, and the tests that read them belong to the course's
legs and to the owner's later naming.

Owner decision by card, 18 November 2026. The owner's words that day name "a variety of
other examples specs, which I assume corresponds to the example input library" as part of
what Castr must work with before it moves, and the card's answer says what working with
them means: "Never wrong, never crashes (Recommended)". On 20 November 2026 the owner set a
stricter standard, verbatim: "What I want is to not have to rework Castr if Oak adds an
additional, valid field type to their spec". On every OpenAPI document in the library,
each valid construct is converted exactly, checked against an independent validator; a
refusal is for an invalid document or an exclusion the owner approves. The library is the
proof for constructs Oak's v1 document does not use yet. The rows the library adds to the
course's PICTURE are where it shows. Specification 0.7.0 (SPEC-PR-6) requires that nothing
unbuilt is reachable from any valid document of the source format. That binds constructs,
not these documents: the library is evidence for it and is still not a corpus.
This plan still pins documents and adds no reader. Its OpenAPI tranches (EC-1, EC-2, EC-3
and EC-6) come first; its JSON Schema tranches (EC-4, EC-5 and EC-7) wait for SPEC-C-2.

## Mechanism

The corpus directory and its validator exist for the Oak documents
(`lib/tests-transforms/__fixtures__/corpus/`). Today the record admits one source kind
(served), one format (JSON), one document kind (an OpenAPI document with `openapi`,
`info.title` and `info.version` as strings) and one flat directory. The library lives
beside it, `lib/tests-transforms/__fixtures__/library/<source>/`, one directory and one
record per source, and the validator covers both roots; this plan does not change the corpus directory or the Oak
file in it. Every candidate source needs a repository kind (repository,
commit, path); between them they need YAML, files a document `$ref`s that are not
documents, JSON Schema documents and JSON Schema test-suite files; and many of them carry
no `info.title` or a numeric `info.version`, so the hash, not the header, is a pin's
identity. EC-1 gives the record that shape and proves it with the first pinned source; the
tranches follow, one source per pull request, and each document kind lands in the tranche
that pins its first document.

The plan carries the rules and the sources. Every count below is the survey's measurement
on 25 September 2026 at the pinned commit, and each tranche re-derives its own file list
from the rules at pickup; a count that differs then is a fact for that pull request, not a
defect in this plan. The survey of candidate sources, with each repository's commit,
licence text and gotchas, is the evidence base:
[the source survey of 25 September 2026](../../research/example-input-corpus-sources-2026-09-25.md).

## Rules

- **Provenance rule.** A file's redistribution terms are the licence of the repository
  whose authors wrote it, read from that repository's LICENSE file. A file the repository
  itself copied from elsewhere, which its README, a `.licenses` directory or the file's
  `info` reveals, is pinned from the origin under the origin's licence, or left out when
  the origin's terms cannot be established. The OpenAPI `info.license` object is the
  licence of the API the document describes, not of the file; it is recorded in the notice
  as document data and read as a signal of another origin, never as a grant. Under this
  rule hey-api's nine vendor copies are the vendors' (left out, or pinned from the vendor);
  readmeio's petstore, petstore-expanded and uspto documents are the OpenAPI Initiative's
  and Castr already carries the Initiative's copies; readmeio's `response-http-behavior`
  and both `schema-encoding-style` documents are Initiative-derived by readmeio's own
  `.licenses/openapi-specification.md` and are pinned under Apache 2.0 from that statement;
  readmeio's `train-travel.json` names a non-commercial licence in its API metadata and
  readmeio states no origin for it, so it is left out; eight more, found at pickup on
  19 December 2026, show another origin and are left out (3.0 `link-example`, the same value as
  the Initiative's; 3.0 `callbacks` and 3.1 `webhooks`, the Initiative's examples changed; the
  three `petstore-simple` documents, cut down from the Swagger Petstore; 3.0 `star-trek`,
  another project's API; and 3.0 `http-status-codes`, whose text it says is MDN's); every
  other readmeio document,
  the ten `openapi-workshop` documents included (their `info.license` says ISC, as API
  metadata), is readmeio's own and pinned under MIT.
- **Named exclusion.** hey-api's `3.0.x/sdk-method-class-conflict.yaml` ("Internal API")
  names no owner and hey-api states no origin for it; it is left out.
- **Fixtures, never tests.** No expectation, expected output or test from any source is
  run or asserted. A JSON-Schema-Test-Suite file is pinned as the bytes it is; the
  validator's header check for that kind reads the array shape and nothing inside
  `tests[]`, and Castr has no other reader of those files.
- **An index is not a source.** APIs.guru's README says only author-contributed
  definitions are CC0 and the rest are held under a fair-use claim, which grants nothing;
  a document found there is pinned from the repository its `x-origin` names.

## Decisions taken in this plan

Each is taken from the survey's evidence and is open to the owner to strike.

- **Which "openapi-ts".** The owner's phrase names two MIT repositories:
  openapi-ts/openapi-typescript (14 top-level fixture files: nine documents and five
  `_`-prefixed fragments the documents `$ref`; its other inputs are inline in test code) and
  hey-api/openapi-ts (feature-named 3.0 and 3.1 documents under `specs/`: 164 documents,
  two `external-shared.json` fragments and eight `invalid/` documents once the rules apply,
  plus 26 for 2.0). The plan takes both: openapi-typescript first, because its small set
  proves the record shape, then hey-api.
- **Identity is the hash.** `info.title` and `info.version` leave the record, the Oak
  entries included: the byte count and SHA-256 already pin a document, the `openapi` field
  is what a document kind is checked by, and many candidate documents carry no title or a
  numeric version.
- **Large vendor documents are left out.** GitHub's two documents (13 MB each) and Stripe's
  (8 MB) would add about 34 MB to the repository's history for ever; DigitalOcean's is a
  derived, bundled artefact the survey records no commit for. A run-time fetch is not an
  alternative: the Corpus definition says copied into Castr's fixtures, the validator
  recomputes from committed bytes, and it runs in the pre-commit hook. The tranches meet
  the width criterion without them; adding one is a repository-weight decision the owner
  can take by naming it.
- **One serialisation per document.** readmeio publishes each document as JSON and YAML;
  the JSON is pinned. learn.openapis.org generates its JSON from YAML; the YAML is pinned.
- **SchemaStore by rule.** The 72 schemas declaring the 2020-12 `$schema` at the pinned
  commit are taken, all of them, because a rule can be recomputed and a hand-picked
  selection cannot; five carry an `http` `$ref`, which is a fact about the bytes and no
  reason to leave them out. The draft-07 set (about 736) is left out: no rule selects a
  usable subset, and the JSON-Schema-Test-Suite draft7 files give keyword coverage for
  that dialect.
- **Test-suite files whose schemas reach the suite's server are left out.** Seven files
  `$ref` or `$schema` a `localhost:1234` remote (`refRemote.json` in each of the two dialects,
  draft7 `optional/cross-draft.json`, draft2020-12 `dynamicRef.json`, `vocabulary.json`,
  `optional/cross-draft.json` and `optional/format-assertion.json`). A test-suite file's
  dialect is its recorded upstream path, since draft7's groups declare no `$schema`.

## Prerequisites

- **EC-0 before EC-1 (blocking).** `ATTRIBUTION.md` and the notices file must exist before
  a record entry can name its attribution and its notice.
- **EC-1 before EC-2 to EC-6 (blocking).** The record shape and the library root must exist
  before a source is pinned.
- **EC-5 before EC-7 (blocking).** The `json-schema` kind lands with SchemaStore, its first
  documents; the meta-schemas reuse it.
- **C2-GATE before EC-4 and EC-5 (blocking).** The JSON Schema tranches wait until work on
  SPEC-C-2 begins, by the owner's decision of 18 November 2026; EC-7 follows EC-5.
- **The plan in force (since 18 December 2026).** [The plan for an AST-only Castr](ast-only-castr.md)
  replaced [the course](../archive/castr-course.md), which this plan calls "the course".
  Its wave T-EC carries EC-1, EC-2, EC-3 and EC-6, its unit T4.1 is the first reader of the
  library, and its Part D holds "MOVE: what travels".
- **The course (since 18 November 2026, this plan precedes MOVE).** Until that day the plan
  sat beside the course and gated nothing in it. By the owner's decisions of 18 November
  the state Castr reaches before MOVE includes the library's standard on its OpenAPI
  documents, so EC-0 to EC-3 and EC-6 precede the course's reader leg and, through it,
  MOVE. Nothing in the course gates this plan, and the plan touches no writer code. The
  course's "MOVE: what travels" section names the specification, the course plan, the
  review record, the doctrine the new repository lacks and the product code; it names no
  plan in `current/`, this one included. EC-0 adds the corpus, the library, their
  validator, the notices file, `ATTRIBUTION.md`, and this plan with its survey while any of
  its todos is open, to that section's statement of what travels, an edit to the course the
  owner reads in EC-0's pull request.

## Acceptance criteria (each with a proof — required)

- **AC-1 Every pinned document is the bytes its record names.** Proof, `repo-safe`:
  `pnpm --filter @engraph/agent-tools validate-corpus-provenance` passes over the corpus
  and every library source directory in `repo-validators:check`. Todos: EC-1 to EC-7.
- **AC-2 Every pinned document has a recorded licence and attribution.** Proof,
  `repo-safe`: the validator checks that each record entry names a section of
  `docs/THIRD_PARTY_NOTICES.md` (the licence text) and an entry in the root
  `ATTRIBUTION.md` (the source's authors by name and its public reference, the canonical
  attribution surface under the documentation-hygiene rule), and that both exist; the Oak
  entries name the OGL section and the Oak entry EC-0 adds. Todos: EC-0, EC-1.
- **AC-3 The library is wide.** Proof, `repo-safe`: the validator's summary line counts
  pinned library documents by kind, declared version (OpenAPI 3.0.x, with `"3.0"` counted
  as 3.0.x, 3.1.x and 3.2.x; JSON Schema draft-07 and 2020-12, a test-suite file's dialect
  taken from its recorded path) and source; at the plan's end the OpenAPI documents come
  from at least three sources, all three OpenAPI minors are present, and both JSON Schema
  dialects are present. Width is a fact about the library, not a proof of any capability.
  Todos: EC-1 to EC-7.
- **AC-4 No third-party test is run or asserted.** Proof, `repo-safe`: the validator's
  unit tests show the `json-schema-test-suite` header check reads the array shape and
  nothing inside `tests[]`; no code under `lib/` reads a library test-suite file. Todo: EC-4.
- **AC-5 The existing OpenAPI Initiative examples are attributed, modifications marked.**
  Proof, `repo-safe`: `ATTRIBUTION.md` names the OpenAPI Initiative and learn.openapis.org
  with its public reference, and `docs/THIRD_PARTY_NOTICES.md` carries CC BY 4.0, the
  commit each unchanged file matches, and each modified file as modified, which
  CC BY 4.0 §3(a)(1)(B) requires; where the course's MOVE leg has not yet run, its section
  names the corpus, the library, their validator, both files, and this plan with its survey
  while any of its todos is open. Todo: EC-0.

## Todos

Each todo is one single-story pull request within the default review budget (PDR-132, at
most two review rounds); EC-2 to EC-6 are independent of each other.

- **EC-0** — two attribution surfaces, created on first use. `ATTRIBUTION.md` at the
  repository root, the canonical surface the documentation-hygiene rule names: each source's
  authors by name (from its copyright line) and its public repository reference, starting
  with the OpenAPI Initiative for `lib/examples/openapi` and Oak National Academy for the
  corpus; every later tranche adds its source's entry. `docs/THIRD_PARTY_NOTICES.md`, the
  file the testing strategy's licensing bullet names: the licence texts, starting with the
  CC BY 4.0 notice for the OpenAPI Initiative examples, from the survey's comparison of
  25 September 2026: 24 files match learn.openapis.org at its pinned commit byte for byte,
  `v3.1/tictactoe.yaml` matches an earlier learn commit, and three are modified
  (`v3.0/uspto.json`, edited in Castr at `SHA:d5bb5534`; `v3.0/api-with-examples.yaml` and
  `v3.0/uspto.yaml`, matching no learn revision), marked as modified; it records that
  `petstore-expanded` declares Apache 2.0 and `petstore` declares MIT in `info.license`. The
  Oak OGL notice moves here from the corpus README, which links to both files. The examples
  fetcher (`pnpm fetch:examples`, `lib/scripts/examples-fetcher.mts`) and its instruction in
  `lib/examples/README.md` are retired in the same pull request: it deletes
  `lib/examples/openapi` and replaces it with an unpinned clone of learn's default branch,
  which would overwrite the three deliberately modified files and detach every file from the
  commit the attribution names; a refresh of that directory is a new pin under this plan's
  rules, never a re-fetch. Where the course's MOVE leg has not yet run, one sentence in its
  section names the corpus, the library, their validator, both files, and this plan with
  its survey while any of its todos is open. No pin record changes.
- **EC-1** — the record shape, red first: a `repository` source (`repository`, `commit`,
  `path`) beside `served`; a `format` (`json` or `yaml`) per entry; a `kind` per entry,
  `openapi` (checked by its `openapi` field alone) or `fragment` (checked by hash alone,
  for a file a pinned document in the same record `$ref`s, which the tranche's review
  confirms); `infoTitle` and `infoVersion` removed; a second validator root,
  `lib/tests-transforms/__fixtures__/library/`, holding one subdirectory and one record per
  source, with `file` a relative path inside that directory and a traversal guard in place
  of today's no-separator rule (security-expert reviews it); the corpus directory unchanged;
  a `notice` per entry naming its section in the notices file; the summary line of AC-3.
  `.prettierignore` and `.gitattributes` cover `library/**` as they cover the corpus,
  keeping each `provenance.json` and README formatted. Each entry's `notice` names its
  section in the notices file and its source's entry in `ATTRIBUTION.md`, and the validator
  checks both exist (AC-2). The first source is pinned in the
  same pull request: openapi-typescript's 14 top-level fixture files at the survey's
  commit, nine documents and five fragments, so the shape has real instances the moment it
  lands.
- **EC-2** — hey-api/openapi-ts `specs/3.0.x` and `specs/3.1.x`, `invalid/` included, under
  the rules; run the command in `lib/tests-transforms/__fixtures__/library/README.md`,
  "Adding a source", over the source directory before staging (the survey measured
  no findings outside the excluded vendor copies). MIT notice.
- **EC-3** — readmeio/oas `packages/oas-examples` 3.0 and 3.1, JSON only, under the rules;
  MIT and Apache 2.0 notices, each document's `info.license` recorded as document data.
- **EC-4** — JSON-Schema-Test-Suite `tests/draft7` and `tests/draft2020-12` files, whole,
  under the rules; the `json-schema-test-suite` kind lands here with its header check.
  MIT notice.
  Before pinning anything, settle one clash: `design/model-prototype` at `SHA:6ef235ae`, not on
  `main`, already pins this suite in `lib/tests-transforms/__fixtures__/json-schema-test-suite/`,
  by other rules (only the files that apply to Draft 2020-12, from upstream's
  `validation/tests/`, as kind `tests`), and code there, in
  `lib/tests-picture/design/official-suite/`, reads those files and asserts their expected
  results, which AC-4 forbids.
- **EC-5** — SchemaStore `src/schemas/json` files declaring the 2020-12 `$schema`; the
  `json-schema` kind lands here, checked by its `$schema` field. Apache 2.0 notice.
- **EC-6** — learn.openapis.org `examples/v3.2` (two documents), YAML. CC BY 4.0 notice,
  the section EC-0 creates.
- **EC-7** — the OpenAPI Initiative meta-schemas for 3.1 and 3.2: at each of the `v3.1-dev`
  and `v3.2-dev` branch commits the survey records, every schema document in
  `src/schemas/validation/`, each a `json-schema` document; the survey measured four on the
  day (`schema.yaml`, `schema-base.yaml`, `dialect.yaml`, `meta.yaml`), re-derived at
  pickup from the directory listing at the commit. The four refer to one another and to
  the JSON Schema 2020-12 meta-schema by absolute `$id` URI; the pin is of the bytes, and
  how a reader maps those URIs to the pinned files is decided when a capability names them
  in its corpus, never here. Apache 2.0 notice.

## Execution contracts

The plan skill's executable-plan requirements, stated here where the one-page delivery
template omits them.

- **Quality gates.** Each todo lands through the repository's own chain: the pre-commit
  hook (format, secret scan, markdownlint, manifest keys, `repo-validators:check`, knip,
  dependency boundaries, build, type-check, lint, tests) and the pre-push `check:ci`; a
  tranche's focused proof is `pnpm --filter @engraph/agent-tools validate-corpus-provenance`
  exiting 0 with its summary line, and the validator's unit tests. Milestone readiness uses
  the canonical aggregate gate named in
  [the quality-gates component](../templates/components/quality-gates.md). Every gate passes;
  a failing gate means the work is not done.
- **Proof contract.** AC-1, AC-2 and AC-3: `integration`, the validator command over the
  committed tree, its exit status and summary line. AC-4: `unit`, the validator's unit tests
  for the `json-schema-test-suite` header check, plus a `non-code` search showing no reader
  of library test-suite files under `lib/`. AC-5: `non-code`, `ATTRIBUTION.md`, the notices
  file and the course plan's MOVE sentence read by the reviewer. Tests for the validator's new shape are written
  red first in EC-1 and EC-4 and land in the same commit as the code that greens them; every
  other todo is data and notices, with the validator as its proof.
- **Foundation alignment.** [`principles.md`](../../directives/principles.md): strict at the
  boundary (the record schema rejects what it does not know) and the closed shape (each
  source kind and document kind arrives with its first instance).
  [`testing-strategy.md`](../../directives/testing-strategy.md): fixtures are reused,
  third-party tests are not, per the Licensing and Provenance bullet; a pin check is a
  repository validator, never a product test.
  [`requirements.md`](../../directives/requirements.md): the formats read are OpenAPI 3.0.x
  to 3.2.x and JSON Schema draft-07 and 2020-12, which is the library's span.
- **Plan-body first-principles check.** The
  [rule](../../rules/plan-body-first-principles-check.md) fires at three points: the shape
  clause before EC-1's schema change (the validator proves the repository's pins, never a
  vendor's behaviour); the landing-path clause before each tranche's first commit
  (`.prettierignore`, `.gitattributes` and the secret scan must cover the new directory
  before its bytes land); and the vendor-literal clause at every pickup (each commit hash,
  path and licence text in this plan and the survey is re-read from the source before it is
  pinned).
- **Readiness reviewers.** `assumptions-expert` reviewed this plan twice before it was
  marked current. At pickup: `security-expert` on EC-1's traversal guard, `config-expert`
  on the ignore and attribute rules and the secret-scan step, `test-reviewer` on the
  validator's tests, and `docs-adr-expert` on the notices file and the corpus README.
- **Learning loop.** Each tranche's closeout writes its lesson to the napkin; the plan's
  completion runs the consolidation workflow before the plan moves to `current/complete/`.
- **Lifecycle triggers.** Per [the lifecycle-triggers component](../templates/components/lifecycle-triggers.md):
  session entry through `start-right-quick`; this plan is the work-shape declaration; a
  claim on the library directory and the validator before each tranche edits them; the
  collaboration log on any change of direction; every session closes with `wrap`. The plan
  moves to `active/` when EC-0 is picked up and to `current/complete/` when every todo is
  done and AC-1 to AC-5 are proven: the criteria's thresholds are met before EC-3, EC-5 and
  EC-7 land, so the todos, not the criteria alone, close the plan.

## Risks

- **Secret scanning over third-party bytes.** The pre-commit hook scans what is staged, so
  a finding on a pinned document refuses the commit that adds it. Each tranche runs
  the command in `lib/tests-transforms/__fixtures__/library/README.md`, "Adding a source",
  over its source directory before staging; the survey measured no findings
  in any planned set, and all findings in hey-api sit in vendor copies the rules exclude.
- **An upstream licence change after the pin.** The grant is the licence at the pinned
  commit, which the notice records; a later change upstream does not alter it, and a
  refreshed pin is a new entry under the licence at its own commit.

## Out of scope

- **Reading the documents.** No transform scenario, proof or reader is added; SPEC-PR-6's
  check runs capability corpora, and a library document joins one only when the owner
  names it in the specification. The reader for the standard of 18 November 2026 is the
  course's, not this plan's.
- **Running or asserting third-party tests.** The owner's ruling covers fixtures only;
  Castr's target behaviour may differ.
- **APIs.guru's acquired definitions and unattributed vendor copies**, for the rules above.
- **The large vendor documents** (GitHub, Stripe, DigitalOcean), for the weight reason
  above; the survey keeps their commits and licences for the owner.
- **A table of what today's parser rejects.** SPEC-PR-6's required check is that record,
  in code; a committed table of the present parser's failures would be a second record,
  and the course's MEASURE leg keeps its probe out of the repository.
- **Swagger 2.0 documents.** The specification does not read OpenAPI 2.0.
- **Zod input documents.** The owner's words name schemas and the openapi-ts fixtures,
  which are OpenAPI and JSON Schema documents. Zod is a read format, but the technique by
  which it is read is SPEC-N-3, an open item of the specification; a Zod input
  set is planned when that decision lands. TypeScript is not read.
- **Pinning or reverting `lib/examples/openapi`.** The set already serves the tests that
  read it; it gains its attribution in EC-0 with its modifications marked, its fetcher is
  retired so nothing can replace it unpinned, and a provenance record for a directory that
  mixes copied and Castr-authored files needs an authored source kind no other directory
  needs.
