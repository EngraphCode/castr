# Account Access — GitHub and Owner Notification Delivery

Account-side prerequisites shared by every session type this repo runs — interactive
cloud sessions, scheduled Routine firings, and The Watcher alike. Indexed by the
[account-portability register](./account-portability-register.md); the proof-programme
parent plan's §Operating protocol step 1 cites this document for the Routine's GitHub
and notification prerequisites. First recorded in the parent plan's Q-01 evidence
record (2026-08-22/23); consolidated here 2026-08-25 when the register became its second
consumer.

## GitHub access

- Host the repository where GitHub Actions runs `.github/workflows/ci.yml` — the
  programme's merge bar (ADR-051 clause 3, "every check green") reads these checks. The
  workflow consumes no repository secrets, so CI needs no secret provisioning on a new
  host. CI triggers only on pushes to `main` and on pull requests: a plain
  feature-branch push runs nothing, which is why the settings validation below uses a
  draft PR.
- Grant the account's Claude GitHub access and scope it to the repository: the
  organization-side admin grant plus the user's GitHub connector authorization.
- Attribution uses the account's default credentials (owner direction 2026-08-23,
  recorded in the parent plan's Q-01 evidence record); agents self-identify inside
  comment bodies and commit trailers per the standing PR rules.
- Merge control has two halves, and a new host must recreate both: ADR-051 clause 3
  governs merge **authority** for programme PRs (condition-based, no per-PR owner
  approval), while the platform-side **enforcement** is the repository settings below —
  the ruleset blocks a red merge for everyone; the firing's clause 3 check decides an
  unattended green one.
- Validation (access): a fresh session reads the repo and pushes a branch — the Q-01
  Kingfisher proof shape (parent plan, Q-01 evidence record). A branch push verifies
  contents access only: it triggers no CI and exercises no pull-request permission, so
  the draft-PR settings validation below is also the proof of PR-creation and CI
  access — run it before enabling the Routine, not merely after recreating settings.

## Repository settings

GitHub-side, dialog-configured, and therefore re-created by hand on a new host; this
section is the repo-side record (sources: the `ci.yml` header comments, the
`pr-lifecycle` skill's checks-harvesting contract, and the 2026-07-03 delivery record
in `repo-continuity.md`).

- **Branch ruleset on `main`**: requires the `quality-gates` status check (the
  workflow's fail-closed fan-in job deliberately reuses that context name), and
  enforces the `code_scanning` rule server-side. Coverage is not a ruleset matter:
  its thresholds live in each workspace's `vitest.config.ts`, and `pnpm test:coverage`
  fails below them inside the `unit-tests` job. Verify against the live ruleset when
  recreating; drift between this record and the dialog is resolved by reading the
  dialog and updating this file.
- **CodeQL**: enabled via GitHub's **default setup** in the repository's Security
  settings, not as a workflow job — the `ci.yml` header records why (default setup
  rejects SARIF uploads from advanced-setup workflows for the same languages).
- **Validation (settings)**: open a draft PR from a scratch branch, observe the full
  check set report against it — the `quality-gates` fan-in, CodeQL, and the ruleset's
  code-scanning rule — then close the draft.

## Owner notification delivery

- The owner runs the Claude mobile app with push notifications enabled on their device:
  push is the channel that owner-blocking alerts assume (ADR-051 clause 7 as amended per
  QD-8 — "assume I am not around, and that an alert must be sent via the mobile claude
  app").
- The proof-programme Routine's completion-notification channel set is programme-owned
  configuration the owner sets on the Routine (ballot B-15, as currently amended —
  latest 2026-08-27: push + Slack, no email).
- Validation: any scheduled firing's completion notification received on the owner's
  device.
