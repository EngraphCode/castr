# Commit SHAs in Collaboration Content

When writing a git commit SHA into ANY collaboration surface authored
during a session, write its first nine characters.

A `SHA:` mark before it is allowed. It says to a reader that the value
is a commit. It changes nothing in the secret scan.

## In-Scope Surfaces

The rule applies to agent-authored content in collaboration state:

- `.agent/state/collaboration/comms/*.json` — comms event bodies
- `.agent/state/collaboration/shared-comms-log.md` — rendered comms log
- `.agent/state/collaboration/conversations/*.json` — decision threads
- `.agent/state/collaboration/escalations/*.json` — escalation cases
- `.agent/state/collaboration/handoffs/*.md` — handoff records
- `.agent/state/collaboration/active-claims.json` — claim `notes` field
- `.agent/memory/active/napkin.md` — napkin worked-instance entries
- `.agent/memory/operational/threads/*.md` — thread records
- `.agent/memory/operational/repo-continuity.md` — continuity surface
- Plan body markdown under `.agent/plans/**/*.plan.md`
- Commit-queue intent `notes` field (in `active-claims.json`)

Permanent docs (ADRs, PDRs, governance docs, principles,
testing-strategy, rules) remain governed by the
[no-moving-targets-in-permanent-docs](./no-moving-targets-in-permanent-docs.md)
rule — marked or not, SHAs do not belong in those surfaces.

## Why

`gitleaks` `generic-api-key` can read a full SHA as a credential where a
word such as "token" or "key" stands before it, and the commit is then
refused. Nine characters pass, and git finds the commit by them.

## What to Write

| Impulse                                                     | Wrong move                                   | Right move                                                                                                                              |
| ----------------------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| "Reference the landed commit in a marshal-update broadcast" | all forty characters                         | `Landed PDR-073: 6ebaae58f`                                                                                                             |
| "The scan refuses a value in my text"                       | Mark it, or rewrite the line until it passes | Run `git cat-file -t <value>`: if it prints `commit`, write the first nine characters; if it prints anything else, treat it as a secret |

## Hook / Tooling Layer

There is no write-time hook for this rule — failure surfaces at
`.husky/pre-commit`, in `pnpm secrets:scan` and in CI.

## Related Surfaces

- [`.agent/rules/no-moving-targets-in-permanent-docs.md`](./no-moving-targets-in-permanent-docs.md)
  — the broader principle for permanent-doc surfaces.
- [`.agent/skills/commit/SKILL-CANONICAL.md`](../skills/commit/SKILL-CANONICAL.md)
  — commit workflow, whose hook runs the scan.
