# Commit SHAs in Collaboration Content

When writing a git commit SHA into ANY collaboration surface authored
during a session, write its first nine characters.

A `SHA:` mark before it is allowed. It says to a reader that the value
is a commit.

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
word such as "token" or "key" stands before it, and the scan then
refuses it. One id of nine characters passes, and git finds the commit by it.

## What to Write

| Impulse                                                     | Wrong move                       | Right move                                                                                                                                 |
| ----------------------------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| "Reference the landed commit in a marshal-update broadcast" | all forty characters             | `Landed PDR-073: 21fca254c`                                                                                                                |
| "The scan refuses a value in my text"                       | Rewrite the line until it passes | Run `git cat-file -t <its first nine characters>`: if it prints `commit`, write those nine characters; if not, treat the value as a secret |

## Hook / Tooling Layer

There is no write-time hook for this rule — failure surfaces in the
secret scans: the pre-commit hook's, of what is staged, and
`pnpm secrets:scan`, which the pre-push hook and CI run.

## Related Surfaces

- [`.agent/rules/no-moving-targets-in-permanent-docs.md`](./no-moving-targets-in-permanent-docs.md)
  — the broader principle for permanent-doc surfaces.
- [`.agent/skills/commit/SKILL-CANONICAL.md`](../skills/commit/SKILL-CANONICAL.md)
  — commit workflow, whose hook runs the scan.
