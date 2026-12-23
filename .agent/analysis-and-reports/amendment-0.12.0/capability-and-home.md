# What Castr does first, where it lives, and what green covers

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

Clauses: **SPEC-C-1**, **SPEC-C-2**, **SPEC-P-3**, **sections 6, 10 and 11**, and **SPEC-G-2**,
which is put as a question of its own in section 7.

## 1. SPEC-C-1: JSON Schema output joins the first capability

**New text.** One item joins the list that begins "Castr produces":

> - JSON Schema 2020-12 for every schema, at the same addresses as the Zod: one schema that stands
>   alone, or several that share one set of definitions.

**Replaces** nothing in SPEC-C-1. It takes one pair out of SPEC-C-2 (section 3 below).

**Evidence.** ajv on the JSON Schema that Castr writes decides as ajv on the source does: 63,103
samples, 0 disagreements, at all 206 addresses (`slice/oak-samples.e2e.test.ts`). In
`slice/mcp-room.e2e.test.ts` each schema of three MCP tools "stands alone and decides as Ajv by the
raw".

**If no.** The consumer needs JSON Schema for the inputs and outputs of its MCP tools. It would have
to make it from the OpenAPI document itself, and so keep a source of OpenAPI handling outside Castr.

## 2. SPEC-C-1: nothing outside Castr reads the document's structure

**New text.** Part 2 of "Accepted when" begins:

> 2. in the consuming workspaces, `openapi-zod-client`, the `openapi-zod-client-adapter` package,
>    `openapi-typescript` and `openapi3-ts` are removed; no code outside Castr reads the structure of
>    an OpenAPI document; no string or regular-expression rewriting of Castr's output remains; and
>    their build, type-check and tests pass.

**Replaces** "`openapi-zod-client`, the `openapi-zod-client-adapter` package and `openapi-typescript`
are removed, no string or regular-expression rewriting of Castr's output remains, and their build,
type-check and tests pass." The sentence after it, on the Zod 4 release, stays.

**Evidence.** In the consumer's repository at commit `92c558e84`, two manifests declare `openapi3-ts`
and 82 files import it. Typed editing in the prototype shows that the model can do the one change the
consumer makes to the raw document today: an `oakUrl` added to one response changes the four outputs
there and nowhere else (`slice/edit/edits.e2e.test.ts`). That the consumer needs nothing else from the
raw document is not shown. It is shown only when the consumer's build runs on Castr.

**Check.** None yet. It belongs in the consumer's repository, and lands with the removal.

**If no.** The consumer keeps a second reader of OpenAPI, which can disagree with Castr.

## 3. SPEC-C-2: which pair comes first, and TypeScript is never a source

**New text.** The title and the owner's quotation stay. These two paragraphs join the end of the clause:

> Zod to OpenAPI is the first pair of this capability to be built. A Zod 4 module goes in, with the
> facts about the API that Zod cannot hold given beside it as data, and an OpenAPI document comes out
> at the version section 6 names. Work on reading Zod starts when SPEC-N-3 is answered here by
> amendment. The other pairs follow.
>
> TypeScript is written and never read. It is the source of no pair, now or later: Castr is for
> schemas of data that is sent and received, and not for every description of a shape.

Its first sentence gains an ending:

> C-2 is met with full JSON Schema support: every valid construct of Draft 2020-12 and Draft-07 is
> carried and expressed or receives an `UNEXPRESSIBLE` rejection. OpenAPI to JSON Schema 2020-12 is
> in SPEC-C-1.

In the table of section 6, the row for TypeScript types reads:

> | TypeScript types | never read | yes |

**Replaces** the first sentence, and "not read" in section 6. Nothing else of SPEC-C-2 changes: every
direction among JSON Schema 2020-12, Draft-07, OpenAPI and Zod is still owed, with the official test
suite.

**What this does not settle.** How Zod is read (SPEC-N-3), how a Zod module that cannot be read is
refused, where the document's title and version come from, and the rows of Appendix B for this pair.
They are for the next amendment. So approving this version lets nobody write a Zod reader.

**Evidence.** The output half: the prototype writes Oak's document back from the model as OpenAPI
3.1, with three kinds of difference in notation and no other (`slice/oak-returns.e2e.test.ts`). It
does not yet write 3.2.1. The input half rests on trials and not on a test in the repository.

**If no.** To the order: nothing in the first capability changes, and the pair waits with the others.
To TypeScript: section 6 still says it is not read, but a later amendment could add it.

## 4. SPEC-P-3: which address a schema gives for its dialect

A JSON Schema says which dialect it is in by an address, `$schema`. In the standard dialect of
2020-12, `format` is a note that a validator may ignore. A dialect in which `format` must be checked
has to be a different dialect with an address of its own, because only the schema that describes a
dialect can declare its vocabularies (JSON Schema Core, section 8.1.2).

**New text.** The second sentence of the clause becomes:

> A JSON Schema 2020-12 document that Castr writes to stand by itself names a dialect that declares
> the format-assertion vocabulary, at an address Castr states. A schema that Castr writes to be placed
> in something else, such as a tool definition, names the standard dialect,
> `https://json-schema.org/draft/2020-12/schema`, because its reader knows that address and may refuse
> another. There `format` is asserted only by a validator told to assert it, and the run's report says
> so once.

**Replaces** "JSON Schema 2020-12 that Castr writes declares the format-assertion vocabulary." The
first sentence stays: "Castr reads `format` as an assertion in every format and writes it as one
wherever the target can assert."

**Evidence.** `alone` in the prototype gives the standard address, and `together` leaves `$schema` to
the caller, whose root it is (`slice/write/json-schema/document.unit.test.ts`). In a trial on 19
December 2026, ajv compiled a schema with the standard address and refused the same schema with an
address of its own: "no schema with key or ref". It also compiled one that stated `$vocabulary` inside
itself, where the statement has no effect.

**Not shown.** Nothing writes the document that stands by itself, and Castr has no address for its
dialect. SPEC-C-1 needs only the embedded kind. The other belongs to SPEC-C-2 and lands with it.

**If no.** Every schema Castr gives the consumer names an address that validators do not hold, and
the tools that carry them are refused.

## 5. Section 10: when Castr moves

**New text:**

> Castr is first brought to its specified state in its own repository: SPEC-C-1's acceptance part 1
> is met, and the capability can be advertised (SPEC-PR-6). Then it moves into the Engraph Open
> Curriculum Ecosystem repository as a set of workspaces, and is fully integrated there. Bringing it
> to that state does not wait for that repository's own move to v1 of Oak's API; integrating it does.
> The owner, 18 December 2026: "OCE will move to v1 before integrating Castr, but it is necessary to
> bring Castr to an appropriate state first, so we will not wait for OCE".

The rest of the section stays: the owner's words of 2 November 2026 striking the extractability
condition, and "This document travels with it as the only description of the destination."

**Replaces** "Castr moves into the Engraph Open Curriculum Ecosystem repository as a set of
workspaces, early in the course, and is fully integrated there."

**Evidence.** None is needed beyond the owner's ruling. That the state to reach is "can be advertised"
is a reading of "an appropriate state", and is his to correct.

**If no.** The document keeps "early in the course", and contradicts the ruling.

## 6. Section 11: room for an MCP tool definition

**New text.** The first item of the list becomes two:

> - Generating MCP tools. The consumer puts a tool together from Castr's output.
> - Reading or writing an MCP tool definition as a format, until the owner names it. The model leaves
>   room for one: it holds an operation's name, summary and description, from which a tool takes its
>   name, title and description, and the schemas from which a tool takes its input and output. Icons,
>   annotations, execution and `_meta` come from whoever makes the tool.

**Replaces** "Generating MCP tools from Zod and TypeScript (stays with the consumer)."

**Evidence.** `slice/mcp-room.e2e.test.ts` makes three tools from the model alone: one whose
parameters share a schema, one with a body, and one whose answer is an array. Each "is a tool by the
SDK's schema, with nothing lost". The test also holds the place of every part a tool can have.

**A limit it found.** MCP lets a tool's output be a choice of objects at its root. Given that as Zod,
the official SDK drops the schema. A consumer wraps it in an object first. Castr changes nothing.

**If no.** Nothing the first capability does changes. The model's room would be a fact with no clause
that keeps it.

## 7. SPEC-G-2: a question of its own

**The question.** You wrote: "our spec cannot be met until main is green and stays green". Does `main`
there mean everything in Castr's repository, or what goes on living as Castr?

**Why it matters.** On 19 December 2026 SonarCloud had 380 open issues on `main`.

| Where                                         | Open issues | What becomes of it                                                                                                                                                                |
| --------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lib/src`                                     | 142         | Nearly all deleted at the swap                                                                                                                                                    |
| The rest of `lib`                             | 30          | Tests, fixtures and scripts: some go, and what stays travels                                                                                                                      |
| `.agent`, `agent-tools`, `.claude`, `.github` | 208         | Tooling for working in this repository. It stays behind when Castr moves, but for the two checks that travel: the approval of this document and the sources of the test documents |

**Recommended: what travels.** New text, if you agree:

> - **SPEC-G-2 Destination green.** This specification is met only while `main` has zero open
>   static-analysis issues of any type or severity, zero security findings awaiting review, and zero
>   open dependency alerts, and stays that way. Until Castr moves (section 10), the static-analysis
>   issues and security findings counted are those in what moves: the product, its tests and proofs,
>   its documents and corpus, and the checks that go with them. Dependency alerts are counted for the
>   whole repository. After the move nothing is left out.

SPEC-G-1 does not change: a pull request still merges only with no new issue anywhere in the
repository, its tooling included.

**Replaces** the one sentence of the clause, which is the first sentence above.

**If you say no,** the clause stays as it is. The 208 issues are then cured before Castr moves, in
files that will not move with it.

**Evidence.** The count is SonarCloud's own, read by folder. It also had no security hotspot awaiting
review. No list of what moves is written yet; until one is, the line between the rows is a forecast.

## 8. The owner's words it rests on

- "Agreed in dropping typescript as an input, Castr is about schemas for data transmission and
  reception, not just any description of shape." (in session, 19 December 2026)
- "Agreed on moving Zod -> OpenAPI up into the current high-level plan" (in session, 19 December 2026)
- "When Castr is ready and integrated, OCE will have no other source of OpenAPI functionality except
  via Castr." (in session, 18 December 2026)
- "We will want JsonSchema <> OpenAPI <> Zod quickly after that to support other upcoming work."
  (`docs/SPECIFICATION.md`, SPEC-C-2)
- "OCE will move to v1 before integrating Castr, but it is necessary to bring Castr to an appropriate
  state first, so we will not wait for OCE" (in session, 18 December 2026)
- "Green in Sonar means two things depending on context, in a PR it means no issues with new code, in
  terms of Castr being in an acceptable and proper state it means zero issues, so a PR can pass
  without main being green, but our spec cannot be met until main is green and stays green."
  (`docs/SPECIFICATION.md`, section 8)
