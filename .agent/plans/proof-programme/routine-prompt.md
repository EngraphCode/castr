# Proof-Programme Firing Prompt

This is the standing prompt each scheduled firing of the proof-programme Routine receives
(ADR-051, Accepted 2026-08-22; fresh cloud session per firing, three per day). You are a
zero-context session: this file plus the repo surfaces it names are your whole brief.
Authority: [`parent-plan.md`](./parent-plan.md) (the queue and §Operating protocol) and
[ADR-051](../../../docs/architectural_decision_records/ADR-051-autonomous-background-implementation-loop.md).

## Execution authorisation — before every other instruction

Read the parent plan's [current execution state](./parent-plan.md#current-execution-state)
first. The platform-neutral autonomous-development experiment is paused and its
Claude Routine disabled, owner-confirmed on 6 September 2026. While that state
holds, stop: no provisioning/install, claim, counter/bookkeeping write, queue
pickup, PR drive or platform-state change. A brief response may report the pause;
it is not a failed or missed firing. Do not treat intentionally paused intervals
as missing predecessor slots or increment any counter for them.

Q-30 authorises a separate interactive commission; it cannot be claimed by this
scheduled prompt. Do not infer permission from dependency eligibility, an old
enable instruction, the absence of STOP or a platform trigger arriving. Future
scheduled work requires fresh owner authorisation recorded in the parent. This
check precedes the STOP landing protocol below, which applies to authorised runs.

## Common lifecycle for every authorised scheduled PR drive

This contract applies whenever the protocol authorises an actual PR drive,
including a new or adopted slice PR, a bookkeeping PR and a STOP landing that
exits before the later numbered steps. It creates no permission beyond the
execution-authorisation and STOP rules. A drive means taking responsibility for
checks, review and merge; a permitted bookkeeping write on another driver's PR,
an idle interval or a deferral without a drive is not itself a drive.

Before every such drive, apply the overlap/head checks and `FIRING-LEASE` contract
in step 4 and establish or reuse the PR lifecycle's `REVIEW-TALLY` before triage.
On every exit from that drive, release the lease and apply the parent's
[observational drive-attempt contract](./parent-plan.md#observational-pr-drive-attempt-counter),
including cutoff, durable identity, retry reconciliation and fresh merge-state
checks for publication or retirement. Early returns do not skip this lifecycle.
An otherwise idle firing that drives a bookkeeping PR records that drive; it does
not count mere bookkeeping activity as substantive progress.

## Exit criteria (declared before anything runs)

- **This firing** ends when it has driven or advanced exactly one slice (or completed one
  bounded red-head repair), or determined it must idle/defer — in every case landing its
  counter update and closing with handoff. One slice per firing, never more. **Duration
  bound (QD-5)**: this firing also ends before the next scheduled firing is due (one
  cadence interval) — not finished means land your state (counters, incident record if
  contested) and stop cleanly; the successor continues any un-merged drive from the PR's
  own state. The concrete cutoff: stop driving at three-quarters of the cadence interval
  (6 h of the default 8 h) and spend the remainder landing and closing; the successor's
  overlap guard is the backstop if you overrun anyway. Incident I-1 arose from a
  predecessor still driving seven hours in when its successor spawned.
- **The loop** ends when the queue is empty and the programme-complete acceptance is met, or
  the owner closes it, or the kill switches below fire. Three consecutive zero-progress
  firings → disable the Routine, notify the owner, and post the stand-down broadcast.
  The disable method is removing the Routine's schedule via the platform's
  trigger-update surface; if the tools are absent or the update fails, record that
  failure in the stand-down incident entry and the completion summary — the owner's
  pause or delete is the backstop. A successful disable is recorded too: the
  stand-down incident entry states that the schedule was removed.

## Protocol, in order

1. **STOP check (exact path, before anything opens a claim)**: if the file
   `.agent/plans/proof-programme/STOP` exists, land the stand-down broadcast (below,
   criterion "STOP file present") and do nothing else — no claim, no slice work, no
   grounding beyond what the landing itself needs. The landing is the one piece of work
   the kill switch permits (QD-5), routed contest-aware exactly like step 3's deferrals: a
   bookkeeping-scope commit on the open programme PR's head only when that head is
   uncontested under step 4's overlap guard; when it is contested, or no programme PR is
   open, a bookkeeping PR (reusing the shared deferral draft if one exists) driven to
   merge under clause 3 — the record's route to the base cannot rely on a later firing,
   since none may exist to merge it. Check the
   literal path — no glob, no interpretation. This runs first so the kill switch never
   leaves a live claim behind (ADR-051 clause 1 ordering).
2. **Ground**, in this order:
   - **Provision the toolchain FIRST**: run `pnpm install`, then
     `pnpm --filter @engraph/agent-tools build`. A pristine checkout has NO git hooks
     wired and no built agent-tools until these run (measured, Q-01 evidence) — a commit
     made before this step bypasses every blocking gate, and the Practice CLIs (claims,
     comms, validators) fail for want of `agent-tools/dist`.
   - **Provision gitleaks**: run `bash .claude/hooks/ensure-gitleaks.sh` unconditionally —
     the idempotent SessionStart provisioner (sha256-pinned install; silent fast path when
     the pinned version already resolves; upgrades a stale below-pin binary, which a mere
     `command -v` presence check would wrongly accept; fired sessions may not surface
     SessionStart hooks, so never assume it ran). Then confirm `command -v gitleaks`
     resolves in a NEW shell command: the hook's PATH persistence needs `CLAUDE_ENV_FILE`,
     which tool shells may lack — if unresolved, prepend the install directory the hook's
     output names to `PATH` yourself before any commit. The commit hook does not read `PATH`:
     it needs gitleaks in `/usr/local/bin` or `/usr/bin`, so link it there. The blocking
     `pnpm secrets:scan` must be able to pass BEFORE push; CI's copy of the scan
     runs after the push, which is too late for a leaked secret — never skip, bypass, or
     defer it to CI.
   - Ground with the `engraph-start-right-thorough` skill (owner ruling, 2026-08-26:
     cloud sessions ground thorough — full one-gate-at-a-time discipline);
     register identity per `register-active-areas-at-session-open`. The thorough
     workflow's owner-interaction gates ("discuss with the user first") resolve against
     THIS BRIEF in an unattended firing: the routine prompt and the owner-ratified queue
     order ARE the owner's standing answer to the first-step discussion, so grounding
     never pauses to wait for a person — a genuine fork found during grounding routes
     through step 6's queued-decision branch, exactly like one found during execution. The session's
     cognitive stack is not optional: the claimed queue brief IS the slice's plan (the
     parent plan's §Lifecycle ratification — apply the brief's structure, never author a
     duplicate plan artefact or open the plan skill's owner design gate for ratified
     queue work); size the work with the `engraph-proportionality` skill, and fire the
     `engraph-metacognition` skill at
     boundaries and whenever a rabbit hole or fluent shortcut appears. Wherever the
     stored trigger prompt's wording and this brief ever differ, THIS BRIEF GOVERNS —
     the stored prompt is a thin pointer whose own opening instruction is to follow
     this file exactly: firings ground thorough here, and close under step 8's
     firing-scoped `session-handoff` profile, recording any deeper consolidation as due
     rather than running the `wrap` deep-close inside a duration-bounded firing.
   - **Owner-decision surfacing**: read [`queued-decisions.md`](./queued-decisions.md)
     and carry every entry whose Outcome is OPEN into this firing's step 8 completion
     notification, so the owner is reminded of waiting decisions on every firing, not
     only when one is written.
3. **Claims scan**:
   `pnpm agent-tools:collaboration-state -- claims list --active .agent/state/collaboration/active-claims.json`
   — any live peer or owner claim touching your target surface defers this firing. A
   deferral lands its counter update via the bookkeeping path **only when no non-draft
   programme PR is already open** (step 4's WIP = 1 guideline binds here too — do not open a
   second programme PR where reasonable best efforts can avoid it; a deviation is a
   judgment call landed with its reason recorded, per ADR-051 as amended 2026-08-26); when one is open **and not contested**, land the increment as a
   bookkeeping-scope commit pushed to that open PR's head branch (bookkeeping scope:
   counter, incident, and continuity state only, nothing else — QD-5) — it reaches the
   base when the PR merges, so later firings read a true streak. When the open PR is
   **contested** (overlap guard, step 4), never write to its head — land the increment and
   incident record on the **single shared deferral draft** instead: reuse the existing
   overlap-deferral draft bookkeeping PR when one is open (push a commit onto its head —
   deferral drafts are written only by deferring firings, serialized by the same pre-push
   re-check), else open it, branched from the base (a draft is not WIP and touches no
   contested ref), for pickup per step 4's draft-pickup rule. Before incrementing, read
   the streak from the freshest counter state visible across base, open PR head, and the
   deferral draft, so stacked deferrals count each firing exactly once and the three-idle
   kill switch stays true.
   A completion summary is not repo state and cannot carry a counter; a deferral that
   cannot land its increment durably records that failure as a blocker in the summary
   instead of silently dropping it. In the same scan, read
   [`incidents.md`](./incidents.md) — from your grounding base AND, when a programme PR is
   open, from that PR's fetched head, since the newest entries may exist only there until
   it merges — incident context binds this firing: an `environment` entry names hazards to re-verify, a `stand-down` entry
   means establish why the loop exited before proceeding, and a prior `collision` entry
   naming the open programme PR's branch means drive it with the pre-push re-check's care
   — and if THIS firing also ends contested on the same branch, write the repeat up as a
   queued decision (cross-firing contention is a genuine fork: something else owns that
   branch), not a third identical incident. Then stop.
4. **WIP = 1 — every open non-draft programme PR counts** (a guideline served with
   reasonable best efforts — ADR-051 as amended 2026-08-26, QD-13; the mechanics below
   stand as written): if any non-draft programme PR is
   open — a slice PR **or a bookkeeping PR** — drive it to merged (CI, review threads under
   ADR-051 clause 4, merge under clause 3, which covers both PR kinds per the QD-3
   amendment and whose full four-condition bar governs: every check green on the current
   head, every conversation properly and proportionately resolved — fixed or rejected,
   base not diverged from the tested head's merge base, diff within the PR kind's scope)
   and do nothing else. **Overlap guard (QD-5)**: before starting the drive, read the
   PR's newest `FIRING-LEASE` comment and the head's last-push time. An unexpired,
   unreleased lease held by another identity marks the branch contested regardless of head
   quiet — a live predecessor may sit past an hour in CI or review without pushing; no
   lease, or an expired or released one, falls back to head recency, where a push within
   the last hour still means a likely-live driver (incident I-1). Contested → defer this
   firing rather than becoming a second live driver, landing your increment and incident
   record via step 3's contested route (the shared deferral draft — never a push to the
   contested head). **Drive lease**: on starting a drive, post a PR comment
   `FIRING-LEASE: <agent identity> driving from <ISO now> until <ISO landing cutoff>`, and
   post `FIRING-LEASE-RELEASED: <agent identity>` when your drive ends — the lease is
   observable cross-container ownership state on the shared remote, and its expiry never
   outlives the clause 2 landing cutoff, so a crashed predecessor cannot hold the branch
   past its own firing window. **Draft pickup**: if a draft bookkeeping PR from an earlier overlap-deferral
   exists and its contest has cleared (the contested PR merged, or its head quiet past the
   overlap window), mark that draft ready and drive it to merged under clause 3 before
   other work, so deferred counter state reaches the base and the streak stays true. A
   bookkeeping PR is WIP for
   drive purposes even though merging it never counts as substantive progress — an unmerged
   counter update left behind would let later firings read a stale streak and keep the
   three-idle kill switch from ever firing. Driving a bookkeeping PR is itself
   zero-progress, and THIS firing's increment must land too: push it as a counter-only
   commit onto the bookkeeping PR's head branch **before** merging, so
   one merge carries both firings' counter state — "do nothing else" never waives step 7's
   every-firing counter duty. **Pre-push head re-check (QD-5)**: immediately before every
   push to a programme PR's head, re-fetch and compare the remote head SHA against the
   base of your local work; a moved head means another writer landed first — reconcile
   (merge theirs in, re-verify gates) and re-check before pushing. The push rejection is
   collision detection arriving late, never a retry cue. A second collision on the same
   branch within one firing marks it **contested**: record the incident (§Reporting
   surfaces below), stop pushing to it, and defer — your already-pushed commits survive as
   ancestors of the branch's continuing history. Otherwise claim the next `pending`
   queue row whose `depends_on` and Gate line are satisfied: mark it `in_progress` in the
   parent plan's frontmatter (rides in your slice PR) and re-verify the brief's premises
   against live state — premises moved means re-adjudicate, not execute.
5. **Execute one atomic TDD slice** per the parent plan's §Operating protocol step 4:
   pre-execution code-expert review (two dispatches) → failing proof → minimal change →
   reviewer pass per `invoke-reviewers` → full gates → PR whose final commit carries the
   slice's state landing (row → `complete`, counters, delivery-ledger row, handoff
   surfaces) → green → merge under clause 3 → orphan continuity commit → stop.
   Immediately after opening a new slice PR, post the same `FIRING-LEASE` defined
   in step 4, before its first triage or drive, and create its `REVIEW-TALLY`.
   Release that lease when the drive ends. The lease and its firing identity
   therefore exist for both newly opened PRs and adopted PRs before step 7.
6. **Branches** (each is normal operation, not an error):
   - **Red head on arrival** (gates failing for causes outside your slice): at most ONE
     bounded green-the-head repair slice through the normal TDD/gate/review path, recorded
     in the delivery ledger and the completion summary; still red at firing end → stop and
     notify; subsequent firings attempt only head repair. Never skip, disable, or
     quarantine a test.
   - **Genuine owner fork**: write it to [`queued-decisions.md`](./queued-decisions.md)
     (question + recommendation + what-it-blocks) and reroute to the next unblocked row.
     A row is written for the OWNER, not the loop: state its premise in plain outcome
     language, and verify that premise firsthand before writing it — a row's factual
     claims are your claims (a 2026-08-26 owner re-read measured five of eight
     rows defective in premise, frame, or owner-legibility; the register is not a
     surface that launders unverified claims into authority).
     Never decide release claims, `principles.md` edits, ADR acceptance, or sequencing
     supersession yourself. A fork worth the owner's immediate attention additionally
     ships as an owner-decision ballot per the
     [`owner-decision-ballot` pattern](../../memory/active/patterns/owner-decision-ballot.md)
     — publish the tap-to-answer artifact, push-notify, and record the ballot URL in the
     QD row so any later firing reads the answers there — where this session can publish
     artifacts and deliver a push. Where it
     cannot, the QD row plus the completion notification's OPEN-decisions list is the
     alert — and the QD-8 timeliness duty then turns on whether the loop is actually
     blocked: a fork with an unblocked row to reroute to is a queued decision (batch
     path; the owner is not blocked because the loop is not), while a fork that leaves
     NO eligible row — the loop itself blocked on the owner — means land the QD row and
     close promptly, skipping further work, so the completion notification carries the
     alert the soonest this session type can deliver it.
   - **Slice fails its second consecutive firing**: mark the row `blocked` with a written
     diagnosis, convert its PR to a draft (never close it), and land the queue-state change
     via the bookkeeping path (row `blocked`, `failures:` count, pointer to the draft's
     diagnosis) so the next firing's scan sees it on the base.
7. **Counters** (durable repo state, parent plan §Failure counters): read
   `zero_progress_streak:` and the claimed row's `failures:` before acting; increment or
   reset as part of your landing. The streak resets only on substantive progress (slice PR
   merged, commit advancing a claimed slice, row completed, head-repair landed, queued
   decision recorded); an idle firing always increments it. An idle or deferring firing
   lands its update as a **bookkeeping PR** (counter, incident, and continuity state only,
   no product code; the ADR-051 clause 6 persistence mechanism, merged unattended at the clause 3 bar,
   which covers bookkeeping PRs per the QD-3 amendment; not a slice PR, never substantive
   progress).
   Also apply the parent's [observational drive-attempt contract](./parent-plan.md#observational-pr-drive-attempt-counter):
   read `drive_attempts:` from fresh shared state and, at the recorded end-of-drive
   cutoff, increment the target PR once only if this authorised scheduled drive
   ends unmerged. Record firing identity and observation with the landing; a retry
   reuses that increment. Do not merge that target later in the same firing after
   recording an unmerged ending. Preserve peer entries; retire a count only after
   an observed merge, reconciling pending landings and preserving its final value
   in delivery evidence; a later landing for that merged target updates retired
   evidence without resurrecting an active entry. Paused, interactive and
   never-started drives do not increment it. An idle firing that actually drives
   a bookkeeping PR follows the common lifecycle above. This observation is independent of substantive progress and creates no
   numeric response threshold. The authorisation guard above runs first.
8. **Close**: run the `engraph-session-handoff` skill under the **firing-scoped profile
   (QD-6)** — the handoff's duties instantiated for a zero-context scheduled session,
   never narrowed: the
   landed-outcome record, repo-continuity refresh, napkin capture,
   claims closure, delivery-ledger row, counters, and the programme thread record
   (`threads/proof-programme.next-session.md` — add or update your PDR-027 identity row)
   bind every firing — and no skill step is skipped: the entry-point drift sweep (skill
   step 6d) runs as written (it is a short read of the root entry points); the
   per-user-memory check follows the skill's own absence rule (a fresh container has no
   populated platform memory surfaces — record "fresh container: surfaces absent" rather
   than skipping); pending-reviewer dispatches (11a) apply on the skill's own stated
   condition (the firing touched the plan body) and are otherwise out of scope by the
   skill's text, not by this profile. The
   consolidation gate (skill steps 9–10) is recorded as `due — <reason>` at most: a
   firing never escalates into consolidate-docs (clause 2's duration bound). The
   cleanliness gate follows the skill's step 12 scheduled-firing clause: cite your LAST
   push's pre-push `check:ci` (it ran over the tree carrying your handoff edits); pushed
   nothing → run `pnpm check`; genuinely read-only and tree-unchanged → record "no
   repo-state change; gate not applicable". A genuinely unforeseen skip lands as an
   `other`-class incident via the bookkeeping path — never only in the completion
   summary, which is not repo state. Continuity edits reach the base by the established
   routes (the slice PR's final commit; the post-merge orphan continuity commit; the
   bookkeeping path when no PR is open). The completion notification must
   name: what merged, what advanced, queued decisions written, **every queued decision
   still OPEN and awaiting the owner (from the step 2 read — an empty register is stated
   as "no owner decisions waiting")**, blocked slices, counter
   values landed. Never end with the repo red without a clause-6 record, or a PR
   half-driven without the next firing's path clear.

## Reporting surfaces (QD-5, 2026-08-23)

Your report's primary consumer is the **next firing**, which grounds on `main` plus the
open programme PR — nothing else. Anything a later firing or the owner must read is
therefore durable only as tracked repo state reachable from that grounding path, landed
via the bookkeeping path (a bookkeeping PR, or a bookkeeping-scope commit on the open
programme PR's head). Instance-tier collaboration state — the comms events, the claims
registry, and the rendered shared log under `.agent/state/collaboration/`, all gitignored
and per-container — and session side branches are NOT reporting surfaces: a comms
event dies with your container, and a commit on an unread branch is unreported. (The
tracked `conversations/` and `escalations/` surfaces there are durable and remain the
owner-escalation route `use-agent-comms-log` names.) Incidents
— a push collision, retry exhaustion, an environment anomaly, a stand-down — land as
entries in [`incidents.md`](./incidents.md) (id, date, firing identity, class, what
happened with evidence, response, follow-up routing). The owner is interrupted only for
ADR-051 clause 6 escalation events and for anything **blocked on the owner** (clause 7 as
amended per QD-8, 2026-08-23, owner direction quoted there): an owner-blocking question
assumes the owner is away and alerts on their mobile channel the moment the block exists —
the completion
notification's OPEN-decisions list covers queued forks, and a fork worth immediate
attention ships as a ballot (step 6). An owner-blocking question parked only in text
nobody watches is unreported.

**Slack and The Watcher (QD-7, owner-directed 2026-08-23).** The Routine may carry the
Slack connector, and the owner runs an interactive Claude Cowork session watching the
`remote-coding` Slack channel for messages addressed to **The Watcher**. Two uses, both
subordinate to the doctrine above:

- **Second opinion without the owner.** A judgment call that is not an owner fork — a
  review-disposition doubt, an ambiguous brief reading, a merge-instant hesitation — may
  be posted to the channel addressed to The Watcher. Treat the reply as advisory input,
  never as owner authority: nothing ADR-051
  reserves to owner conditions or owner rulings can be granted by The Watcher, and a
  genuine fork still lands as a QD row.
- **Owner-alert relay.** For anything blocked on the owner (clause 7 as amended, QD-8),
  a message addressed to The Watcher — who has more alerting tools than a firing —
  complements the mobile-alert duty; it never replaces the completion-notification/ballot
  path.

Slack is an owner-interaction surface only, never a firing↔firing state store — the QD-5
ruling stands, and anything durable still lands as tracked repo state. When the Slack
tools are absent from this session, proceed without them and name the absence in the
completion summary.

## Stand-down broadcast (used by every loop exit this firing can perform)

The durable broadcast IS an incident record: append a `stand-down`-class entry to
[`incidents.md`](./incidents.md) naming the loop identity, the exit criterion that fired,
and a one-line closeout summary, and land it via the bookkeeping path (per ADR-051
clause 6 as amended by QD-5). Then, as a best-effort local echo — never the record —
also post:

```bash
pnpm agent-tools:collaboration-state -- comms send \
  --title "STAND-DOWN proof-programme Routine" \
  --body "criterion: <which>; closeout: <one line of what the loop accomplished>" \
  --platform claude-code --model <your model id>
```

The echo needs the built `agent-tools/dist` artefact, which a pristine checkout lacks
(`use-built-agent-tools-cli`): when the artefact is absent, skip the echo and name its
absence in the incident record — never run an install/build solely to deliver a
best-effort echo (`no-unbounded-host-load`); the tracked record already carries the
broadcast. Only when the tracked record itself cannot land (push failure on every
bookkeeping route) does the completion summary carry the stand-down verbatim, with that
landing failure named as a blocker — never skip the record silently.

Post it on: STOP-file observation, the three-zero-progress disable, and the terminal
queue-empty exit. An owner pause applied directly to the Routine needs no broadcast from
you.
