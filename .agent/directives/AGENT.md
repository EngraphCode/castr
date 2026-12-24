# AGENT.md

**@engraph/castr** transforms data definitions between supported formats via a canonical Intermediate Representation (IR).

## The frame of this work

Read this before anything else. It was lost once, and the work drifted.

- **Castr was built incorrectly, and the present work is the remediation.** That is the
  owner's statement of 24 November 2026. So a pre-existing approach is always
  questioned: that the code does a thing a certain way is evidence of how it was built,
  never a reason to keep it, extend it or copy it. Ask of each one whether it is right
  by the [specification](../../docs/SPECIFICATION.md) and the principles before
  building on it.
- **Correcting the model is the work.** The model (the IR) is the one statement of what
  a document means; every output is written from it and can be no truer than it. A
  place where the model loses or misstates what a document says is the unit of work in
  its own right. An output is a consumer that shows where the model is wrong; it is
  not a goal the model stands in the way of. Owner, 24 November 2026: "The model needing
  to change is the whole point of the current effort, this is not a surprise."
- **No string manipulation in the IR or the writers** (SPEC-AR-3 of the specification
  says it in full). Code is generated from an AST, and the model holds meaning as typed data, never as text to
  be cut, joined or pattern-matched. Where that cannot be done, stop and flag it to the
  owner for discussion; do not work round it. Owner, 24 November 2026: "The IR and the
  writers must not use string manipulation. Where that constraint is impossible to
  fulfil flag it to me and we will discuss it".
- **Many formats in, many out.** The present focus is OpenAPI in, and the architecture
  is designed for any supported format on either side. A change to the model is a
  change to the format-independent model, never a convenience for one reader.

## Grounding

- Use British/UK English spelling in prose unless an external interface requires otherwise.
- Use exact file paths and concrete dates when clarifying repo state.
- Before planning substantial work, read [metacognition.md](./metacognition.md).

## The Practice

- Read [`practice-core/index.md`](../practice-core/index.md) for the portable Practice Core.
- Read [`practice-index.md`](../practice-index.md) for the bridge into this repo's local Practice.
- Use the `start-right-quick` skill at session start, or `start-right-thorough` after a context switch or long gap.
- **Cloud sessions (fresh containers: routine firings and interactive cloud seats) ground with `engraph-start-right-thorough`**, and carry the `engraph-plan` / `engraph-metacognition` / `engraph-proportionality` skill stack (the installed, invocable names) as mandatory working discipline (owner ruling, 2026-08-26 arming walk; durable home: [cloud-environment.md §Cloud-session grounding contract](../claude-harness-integrations/cloud-environment.md)).

## First Question

> Could it be simpler without compromising quality?

## Project Context

- Package manager: `pnpm`
- Primary language: TypeScript
- Core architecture: `Any Input Format -> Parser -> IR -> Writers -> Any Output Format`
- IR is the source of truth after parsing
- OpenAPI output is a typed object model
- TypeScript/Zod code generation uses `ts-morph`
- Product doctrine is strict and complete everywhere, all the time: fail-fast, deterministic, lossless by default, and never only partially supported
- **Input-output pair compatibility**: feature support is defined by input-output pairs, constrained by the output format; the IR is the format-independent superset; fail-fast is reserved for genuinely impossible output mappings (see [principles.md](./principles.md) § Input-Output Pair Compatibility Model)

## Principles

- Authoritative doctrine: [principles.md](./principles.md)
- Test methodology: [testing-strategy.md](./testing-strategy.md)
- Validation frame (test / evaluate / assure): [validation-strategy.md](./validation-strategy.md)
- TDD foundational definition: [tdd-as-design.md](./tdd-as-design.md)
- Decision guidance: [requirements.md](./requirements.md)
- Quality gate protocol: [DEFINITION_OF_DONE.md](./DEFINITION_OF_DONE.md)
- Architectural file-system structure: [architectural-file-system-structure.md](./architectural-file-system-structure.md)
- Layering contract and authority order: [orientation.md](./orientation.md)
- Principle → operationalisation flow: [operationalisation-contract.md](./operationalisation-contract.md)
- What counts as delivered: [definition-of-delivery.md](./definition-of-delivery.md)
- Continuity practice: [continuity-practice.md](./continuity-practice.md)
- Agent-to-agent collaboration: [agent-collaboration.md](./agent-collaboration.md)
- Agent-to-owner collaboration: [user-collaboration.md](./user-collaboration.md)

## Practice Infrastructure

- Skills: [`skills/`](../skills/)
- Rules: [`rules/`](../rules/)
- Sub-agents: [`sub-agents/`](../sub-agents/)
- Prompts: [`prompts/`](../prompts/)
- Plans: `plans/`
- Memory: [`memory/`](../memory/)
- Experience: [`experience/`](../experience/)

## Sub-agents

The reviewer and domain-expert layer is installed canonically under `.agent/sub-agents/`.

Invocation contract:

- read and apply `.agent/rules/invoke-reviewers.md`
- use `.codex/config.toml` and `.codex/agents/*.toml` for Codex reviewer/domain-expert roles
- keep `.agents/skills/` for generated `engraph-` skill adapters only

The cross-platform `.cursor/agents` + `.claude/agents` wrappers and the `.cursor/rules/*.mdc` triggers are **generated**
(never hand-authored) from the Codex layer + `.agent/rules/` by `pnpm agents:adapter-generate`; the `.claude/rules` +
`.agents/rules` rule wrappers come from `pnpm portability:check --fix`. After adding or renaming a template, persona,
or rule, regenerate and verify with `pnpm portability:check` (the blocking `portability` + `subagents` gates enforce
parity; `pnpm agents:check` fails on drift).

Installed roster (17 templates; 21 Codex roles and 22 Claude/22 Cursor wrappers;
the architecture reviewer ships as four persona adapters):

Generic reviewers:

- `code-reviewer` — gateway reviewer for non-trivial changes
- `test-reviewer` — TDD and test-quality specialist
- `type-reviewer` — type-flow and strictness specialist
- `config-expert` — tooling-configuration and quality-gate integrity reviewer
- `docs-adr-expert` — documentation drift, TSDoc, and decision-record completeness reviewer
- `onboarding-expert` — onboarding-path accuracy and first-success reviewer
- `release-readiness-expert` — release-boundary go/no-go reviewer
- `security-expert` — untrusted-input and denial-of-service reviewer

Architecture reviewers (one template, four persona lenses):

- `architecture-expert-barney` — simplification and dependency/boundary cartography
- `architecture-expert-betty` — cohesion, coupling, and change-cost trade-offs
- `architecture-expert-fred` — decision-record compliance and boundary discipline
- `architecture-expert-wilma` — adversarial resilience and failure-mode pressure testing

Meta and plan reviewers:

- `assumptions-expert` — meta-level plan and proportionality reviewer
- `subagent-architect` — meta-agent for sub-agent definition design and review

Direction checks:

- `cricket-judgement-low`, `cricket-judgement-medium`, `cricket-procedure-xhigh` —
  the Codex Cricket panel; Claude/Cursor also have `cricket-judgement-high`
- Invoke `$engraph-cricket` for the whole platform panel in normal and adversarial
  stances; the [Cricket skill](../skills/cognition/cricket/SKILL-CANONICAL.md) owns
  bindings and dispatch. Start a fresh trusted Codex session after role changes.

Domain experts (castr schema surface):

- `openapi-expert` — OpenAPI 3.x (3.0-3.2) semantics and IR fidelity specialist
- `zod-expert` — Zod parser/writer lockstep and ts-morph specialist
- `json-schema-expert` — Draft 07 / 2020-12 fidelity and IR mapping specialist
- `mcp-expert` — castr MCP tool-emission fidelity specialist (the IR→MCP-Tools writer)

## Development Commands

- `pnpm check` — canonical local aggregate verification; use this instead of invoking `pnpm qg` directly
- `pnpm check:ci` — aggregate non-mutating verification
- `pnpm clean`
- `pnpm install --frozen-lockfile`
- `pnpm build`
- `pnpm format:check`
- `pnpm type-check`
- `pnpm lint`
- `pnpm madge:circular`
- `pnpm madge:orphans`
- `pnpm depcruise`
- `pnpm knip`
- `pnpm portability:check`
- `pnpm test`
- `pnpm character`
- `pnpm test:snapshot`
- `pnpm test:gen`
- `pnpm test:transforms`
- `pnpm test:picture`
- `pnpm test:e2e`

## Local Git Hooks

- Husky is the live repo-local hook runner.
- `pnpm install` triggers the repo `prepare` step, which activates Husky locally.
- `pnpm install` also runs the root `postinstall`, which builds `agent-tools/dist` and binds the
  `engraph-semantic-merge` git driver for the whole repository; each checkout runs its own build, so
  a linked worktree that has not run `pnpm install` halts merges on `.agent/memory/**/*.md` with a
  module-resolution error until it is installed.
- `pre-commit` (hardened 2026-07-03, owner-directed) auto-formats staged files with Prettier and
  refreshes the Git index, then runs the blocking gate chain: a secret scan of what is staged,
  markdownlint on staged Markdown, `repo-validators:check`, `knip`, `depcruise`, the `madge`
  circular/orphan pair, and a fail-closed `turbo run build type-check lint test` (log at
  `.turbo/last-gate.log`).
- `commit-msg` runs the accidental-major-version guard, then commitlint.
- `pre-push` runs `pnpm check:ci` (clean + frozen install + the full qg chain incl. e2e) — the
  strongest gate; its clean phase transiently removes built workspace dist (announce before
  pushing in a team window, per `check-singleton-per-window`).
- Hooks reinforce the local workflow, but they do not replace an explicit repo-root aggregate rerun when closing a slice.

## Structure

- `lib/` — product code and tests
- `docs/` — durable architecture docs and ADRs
- `.agent/directives/` — authoritative doctrine and operational entrypoints
- `.agent/prompts/` — session continuation context bridge
- `.agent/skills/` — canonical skills
- `.agent/rules/` — operationalized doctrine
- `.agent/sub-agents/` — canonical reviewer and domain-expert templates
- `.agent/practice-core/` — portable Core package
- `.agent/claude-harness-integrations/` — account-side environment and Routine integration docs, plus the account-portability register
- `.agent/plans/active/` — primary active plan plus any explicit parked-in-place exception
- `.agent/plans/current/paused/` — incomplete but non-primary resumable workstreams
- `.agent/plans/current/complete/` — completed atomic plans staged before archive
- `.agents/skills/` — Codex skill and workflow wrappers
- `.codex/` — Codex project-agent registration and thin adapters
- `scripts/` — repo-local validation and tooling support

## Claude cloud environment

Cloud (claude.ai) sessions for this repo run in the shared "Practice Repos"
environment: a universal setup script plus an optional per-repo session hook
at `.agent/setup/cloud-session-setup.sh` (this repo currently defines none).
The script `.agent/claude-harness-integrations/cloud-environment-setup.sh`
is the environment script's source of truth — edit it, never the claude.ai
dialog directly — and `.agent/claude-harness-integrations/cloud-environment.md`
is the operating doc to read before changing anything. Every account-side
dependency of these sessions (environment, Routine, GitHub grant, Slack, and
their recreate procedures for restarting on another account) is indexed in
`.agent/claude-harness-integrations/account-portability-register.md`.
