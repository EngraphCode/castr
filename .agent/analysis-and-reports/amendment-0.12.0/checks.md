# The checks that change when the new core replaces the old

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

Clause: **SPEC-G-3**, with a new **Appendix D** that it names.

In short: SPEC-G-3 says "removing or replacing a check amends this document". When the new core
replaces the old one (the swap), two checks are retired, some change, and five are added. No
check is loosened.

**Approving this retires the old round-trip tests.** A round trip takes a document out to another
format and back again. Section 3 says why these tests prove little, and what stands in their
place. The round trip itself is later work. Nothing here says it is done.

## 1. SPEC-G-3: new text

One sentence is added after the last:

> Appendix D names each check changed by amendment, what replaces it, and from when. A check it
> does not name is unchanged.

## 2. Appendix D: new text

> ### D.1 Changes that take effect in the landing that replaces the model
>
> | Check                                                                                       | What happens                                                                                                                                                                                                                                                                               | What replaces it                                                                                                                                                   |
> | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
> | `test:snapshot`                                                                             | Retired. It compares generated text with saved text                                                                                                                                                                                                                                        | The same input documents, run through the proof of SPEC-G-4. An input in OpenAPI 3.0.x that cannot honestly be stated as 3.1 becomes a case of refusal (SPEC-FV-1) |
> | `test:transforms`                                                                           | Retired, the round-trip tests with it. Its fixtures and their sample values stay                                                                                                                                                                                                           | The proof of SPEC-G-4, the boundary check of SPEC-C-1, the check of SPEC-PR-6                                                                                      |
> | `character`                                                                                 | Kept, rewritten for the new public surface                                                                                                                                                                                                                                                 | Itself                                                                                                                                                             |
> | `test:gen`                                                                                  | Kept, pointed at the new output                                                                                                                                                                                                                                                            | Itself                                                                                                                                                             |
> | `test:e2e`                                                                                  | Three of its six files stay: the local user's workflow, the logger and the package. `ir-fidelity`, `ir-persistence` and `openapi-fidelity` go, because what they test goes                                                                                                                 | The check of SPEC-PR-4 (same input, same bytes). OpenAPI output is tested when it returns with SPEC-C-2                                                            |
> | `test:picture`                                                                              | Kept. It judges the new core. Its lists of what is right are stated again: no construct the Oak document uses is lost, and each other one lost is a located `NOT-YET-BUILT` that SPEC-PR-6 counts. The eight 3.0.x documents that it expected Castr to read must now be refused by version | Itself                                                                                                                                                             |
> | `test` and `test:coverage`                                                                  | The old core's unit tests go with the code they test. Their inputs that still mean something are run on the new core. Of the three architecture tests `task-graph` stays; `ir-completeness` and `layer-boundaries` go                                                                      | The compiler, which refuses a writer that leaves out a kind; the dependency rules below                                                                            |
> | Coverage thresholds                                                                         | Kept, in each workspace's own vitest configuration. The new workspace states its own, none lower than the old core's are today: statements 85, branches 77, functions 90, lines 85                                                                                                         | Itself                                                                                                                                                             |
> | `lint`: `boundaries/dependencies`                                                           | Replaced, because it names the old core's folders                                                                                                                                                                                                                                          | A list of the allowed edges between the new core's parts (SPEC-N-2). An edge not listed fails                                                                      |
> | `lint`: the bans on string methods by name                                                  | Replaced for the new core                                                                                                                                                                                                                                                                  | The string check of SPEC-AR-3, which reads types and so also sees indexing, joining, templates and methods under another name                                      |
> | `depcruise`: `adr-036-encapsulate-ir`, `-parsers`, `-writers`, `-context` and `-conversion` | Replaced, because each guards a folder that goes                                                                                                                                                                                                                                           | The same list of allowed edges                                                                                                                                     |
> | `depcruise`: `no-circular`, `no-orphans`                                                    | Kept, over the new core too                                                                                                                                                                                                                                                                | Themselves                                                                                                                                                         |
> | `packaging:check`                                                                           | Kept. The package has two entry points, `.` and `./cli`. `./parsers/zod` goes, with the reader behind it                                                                                                                                                                                   | Itself                                                                                                                                                             |
>
> ### D.2 Checks added by the same landing
>
> | Check                          | Fails when                                                                                                                                                 |
> | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
> | The string check (SPEC-AR-3)   | string manipulation stands anywhere but the files Appendix C names                                                                                         |
> | The proof (SPEC-G-4, SPEC-G-5) | ajv on the source, the generated Zod, the generated TypeScript types and the generated JSON Schema do not all agree, or a constraint can be deleted unseen |
> | The boundary check (SPEC-C-1)  | an operation's address, parameters, media types or response keys differ from the source document, read without Castr                                       |
> | The unbuilt count (SPEC-PR-6)  | the number of constructs raising `NOT-YET-BUILT` rises                                                                                                     |
> | Old and new apart              | the new core imports anything of the old                                                                                                                   |
>
> ### D.3 Changes already made
>
> | Check    | What happened                                                                                                                                                                                                     |
> | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
> | Coverage | It was an upload to GitHub, which a rule there judged. It is now the thresholds in each workspace's vitest configuration. `test:coverage` fails below them, and `unit-tests` fails for a workspace with no report |
>
> ### D.4 Unchanged
>
> The continuous-integration jobs `secret-scan`, `install`, `static-checks`, `build`,
> `unit-tests`, `structure-checks`, `proof-suites` and `quality-gates`, the last being the one
> that a merge requires and that fails unless every other passed. In them: `secrets:scan`,
> `build`, `format:check`, `type-check`, `lint` but for the two rows above, `madge:circular`,
> `madge:orphans`, `knip`, `markdownlint-check:root`, `portability:check`, `skills:check`,
> `agents:check`, the direct check of manifests for duplicate keys, and the sixteen validators of
> `repo-validators:check`, the approval of this document among them. Each that reads a workspace
> reads the new one too.

`test:scalar-guard` is deleted with the code it guards. It is in neither the job list nor `pnpm qg`,
so it is not one of the checks SPEC-G-3 counts. `unit-tests` runs `test:coverage` where `pnpm qg`
runs `test`: the same tests.

## 3. Why the old round-trip tests prove little

Read from `lib/tests-transforms/` on `main` at commit `37587be5`.

- **OpenAPI to Zod and back** (scenario 3) has two tests. The first counts the schemas before and
  after: `expect(zodParsed.ir.components).toHaveLength(originalSchemaCount)`. A schema whose content
  is wrong still counts. The second says it "maintains equal behavior", and checks nothing. Its
  helper `assertValidationParity` returns at once when a fixture has no sample values, and none of
  the five fixtures has any: the samples are for `objects`, `unions` and five others, and the
  fixtures are `tictactoe`, `webhook`, `petstore` (twice) and `callback`.
- **So a real loss passes.** In a trial on 19 December 2026, the schema `Pet` of the expanded
  petstore went out and back. ajv accepts `{"id": 1, "name": "a"}` for the source and refuses it for
  what returned. Every test of the scenario passed.
- **OpenAPI and back, JSON Schema and back** (scenarios 1 and 5) compare Castr's reading with Castr's
  reading, or names and counts. What the reader loses at the start is missing from both sides.
  SPEC-G-7 already says: "A proof that compares only Castr's outputs with one another proves
  nothing."
- **The round trips that start from Zod** (scenarios 2, 4 and 6) are better. They run sample values
  through the schema before and after. Those samples and the Zod modules they belong to are kept, as
  the first cases for reading Zod. The code they test, the old Zod reader, goes in the swap.

**What stands in their place** asks a stronger question of one direction: does the output decide
every value as the source does, judged by a validator that is not Castr? For Oak's document, in the
prototype:

- "decides every sample as Ajv does by the raw document": 63,103 samples, 0 disagreements (`slice/oak-samples.e2e.test.ts`).
- The Zod and TypeScript types are the same type at 206 of 206 addresses, in both modes of
  `exactOptionalPropertyTypes` (`slice/oak-types.e2e.test.ts`).
- 32 of 32 operations match a reading of the raw JSON that does not use Castr
  (`slice/proof/boundaries.e2e.test.ts`).
- Two one-way returns are shown and will run in the proof: the document returns from the model as
  OpenAPI with no difference that is not in a list of three kinds (`slice/oak-returns.e2e.test.ts`);
  and every schema returns from the generated Zod through Zod's own converter
  (`slice/oak-from-zod.e2e.test.ts`). The second shows that the Zod holds enough. It does not show
  that Castr reads Zod.

Each of these also has cases that break the output on purpose and see the test fail.

**What is not replaced.** Between the swap and the landing of Zod to OpenAPI (SPEC-C-2), Castr cannot
read Zod or JSON Schema, or write OpenAPI, and no test says it can.

## 4. What it replaces

Nothing is struck from SPEC-G-3. Its last sentence stays: "The set of checks is the
continuous-integration job list and the scripts it calls; removing or replacing a check amends this
document." Appendix D is new.

## 5. Evidence for the rest

- The jobs and scripts are read from `.github/workflows/ci.yml` and the `qg` script of `package.json`
  at commit `37587be5`. The counts there: 70 snapshot files, 26 of transforms, 16 of
  characterisation, 6 generated, 6 end to end.
- Forty-four of the 70 snapshot files name a 3.0.x version, which section 6 does not read.
- **The checks of D.2 do not exist in continuous integration yet.** The prototype runs the first
  four by hand or as tests. The dependency list waits for SPEC-N-2.
- **The floor for coverage rests on no measurement of the new core**, which is not written. It is the
  old core's floor, so that nothing is loosened.

Mutation testing changes the code in small ways and asks whether a test notices. It is not in this
amendment. Adding a check does not amend this document. It is its own change, after the new core is
proven.

## 6. What breaks if the owner says no

The swap cannot merge. `test:snapshot` and `test:transforms` import the old core, so they fail when it
goes, and SPEC-G-3 forbids removing them without this. The only other way is to keep the old core
beside the new one, which SPEC-AR-7 forbids ("replace and never bridge"). A no to one row holds that
row only: its check must then be rebuilt on the new core before the swap.

## 7. The owner's words it rests on

- "Yes, green means that, and also that all tests and all validators and all checks pass without
  exception... WITHOUT EXCEPTION." (`docs/SPECIFICATION.md`, section 8, 21 September 2026)
- "We can make coverage gates part of the vitest config" (in session, 19 December 2026)
- "once the fundamen functionality is proven it was always the intention to configure mutation
  testing" (in session, 19 December 2026)
- "make sure that the roundtrips are part of the future feature" and "that is work to explore later, do
  not derail current focus" (in session, 19 December 2026)
