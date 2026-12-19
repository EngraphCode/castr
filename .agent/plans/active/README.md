# Active Plans: Execution Contract

**Purpose:** Define how the `active/` directory is used as the operational entry point for the next session.  
**Status:** Canonical lifecycle guide for active-plan usage.

---

## Core Rule

Plans are **ephemeral execution tools**, not durable architecture records.

Permanent truth belongs in:

- `docs/architecture/*`
- `docs/architectural_decision_records/*`
- stable READMEs and other durable docs

Active plans exist only to drive the **next atomic slice of work**.

Live plan surfaces must also stay strict and complete everywhere, all the time: no half-updated status markers, hidden exceptions, or stranded context.

---

## What Belongs In `active/`

The `active/` directory should contain:

1. this `README.md`
2. one **primary active atomic plan**
3. optionally, one or more **companion active investigation plans** when they are tightly coupled to the same workstream

The default should be:

- one primary plan
- zero companion plans

Companion plans are allowed only when they help the next session investigate a cross-cutting concern without overloading the primary plan. Examples include:

- proof-budgeting or runtime-cost investigation that materially affects semantic diagnosis
- a shared discovery or measurement track that must inform the primary plan before implementation starts

If more than one plan is active, one of them must be explicitly identified as the **primary** plan in:

- `session-continuation.prompt.md`
- `roadmap.md`

---

## What Must Not Happen

Do not use active plans as:

- the permanent source of truth for architecture
- a dumping ground for session history
- a backlog of unrelated ideas
- a hidden place where important context is left stranded

If a conclusion is durable, promote it to permanent docs or ADRs before the plan is archived.

---

## Lifecycle

### 1. Activate

When beginning a new workstream:

- create the new plan in `active/`
- make sure it is the smallest useful atomic slice
- link it from `roadmap.md`
- if relevant, point `session-continuation.prompt.md` at it
- ensure any predecessor context already lives in permanent docs if it is still important

### 2. Execute

While a plan is active:

- treat the plan as the execution contract for the next session
- keep it focused on investigation or implementation steps, not long historical narrative
- update only what the next session genuinely needs
- if a new cross-cutting concern emerges, either:
  - extend the primary plan carefully, or
  - create a companion plan and explicitly cross-link both directions

### 3. Complete

When the atomic slice is complete:

- move the completed plan out of `active/`
- place it in `.agent/plans/current/complete/`
- update `roadmap.md`
- update `session-continuation.prompt.md` if the next session should start somewhere else
- check whether any durable insight still trapped in the plan must be promoted first

If an active planning stub or diagnostic scaffold is rewritten in place into the chosen implementation plan, do not let the bridge decision vanish.

- create a completed record in `.agent/plans/current/complete/` for the finished planning, characterisation, or decision slice
- repoint the rewritten active plan so that completed record is its explicit predecessor
- update the prompt and roadmap so the predecessor chain remains visible to cold-start sessions

### 4. Archive In Batches

Plans in `.agent/plans/current/complete/` are staged completions.

- keep them there while a related cluster of work is still recent or still informing adjacent slices
- archive them in batches into `.agent/plans/archive/` when that group of work is fully settled

Archiving is allowed only after durable context has already been extracted.

---

## Successor Promotion Rule

If a plan finishes and the next slice is known, create the successor plan before or during completion of the previous one so the handoff remains obvious.

The successor should:

- reference the relevant permanent docs first
- reference predecessor plans only as historical context
- avoid repeating architecture that already lives in ADRs or permanent docs

---

## Primary vs Companion Plans

If both a primary and companion plan are active:

- the primary plan owns the main user-facing objective
- the companion plan owns a tightly related supporting investigation
- both plans must cross-link each other explicitly
- the session-continuation prompt must tell the next session when to switch between them

If the companion concern becomes the main workstream, promote it to primary status and update the prompt and roadmap accordingly.

---

## Deletion Test

Before moving or archiving a plan, ask:

> If this plan disappeared today, would we lose any important architectural truth or operational rule?

If the answer is yes, extract that truth first into:

- a permanent architecture doc
- an ADR
- a durable README
- or the next active plan if it is truly only execution context

The goal is that completed or archived plans can disappear without harming future understanding.

---

## Current Repo Pattern

At the time of writing, this repo allows:

- one primary active plan
- one companion investigation plan when the work is tightly coupled

The primary plan is [ast-only-castr.md](ast-only-castr.md). Its companion is
[example-input-library.md](example-input-library.md).

This is stricter than an open-ended “many active plans” model, but more realistic than insisting the directory be literally empty except for one file at all times.

## No Parking — Sequenced Positions Only (owner, 2026-06-09)

There is no parking exception. The owner has stated they never instructed any plan to be "parked in place" and never
would: **all issues MUST be fixed, mostly now; sequencing with a named position in the current plan-of-record is
acceptable; leaving work to an undefined "later" is never acceptable.** (A former "Explicit User-Directed Parking
Exception" section here was invoked on 2026-06-05 with a claimed user instruction the owner never gave; the owner
repudiated the parking framing outright on 2026-06-09.)

When a workstream is unfinished but not the next slice:

- still name exactly one **primary** active plan in `session-continuation.prompt.md` and `roadmap.md`
- move the non-primary workstream to `./current/paused/` carrying its **named position** in the roadmap's
  plan-of-record sequence
- never label work "parked", "untouched", or "resumes later" without a named sequence position
- an attributed owner decision in any continuity surface is precedence, not approval — it must trace to the owner's
  actual words, and when the owner contradicts it, the record is wrong and gets fixed everywhere it propagated

## Paused Workstreams

If an unfinished workstream is still important but no longer the next atomic slice, move it out of `active/` into `.agent/plans/current/paused/`.

Use paused workstreams when:

- the work is incomplete
- the work is still expected to resume
- moving it to `future/` would misrepresent it as later-scope backlog
- leaving it in `active/` would dilute the single obvious entrypoint for the next session

See [`.agent/plans/current/paused/README.md`](../current/paused/README.md) for the paused-workstream lifecycle contract.

---

## Session Entry Expectation

A cold-start session should be able to use:

- `session-continuation.prompt.md`
- the primary active plan
- any explicitly linked companion active plan

without needing hidden context from archived plans.

If that is not true, the active-plan lifecycle has not been followed correctly.
