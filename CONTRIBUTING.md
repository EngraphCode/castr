# Contributing to castr

## Prerequisites

Install these before running the quality gate or pushing:

- **Node.js** 24.x (the workspace `engines`).
- **pnpm** at the exact version declared by the root `packageManager` field.
- **git** 2.41 or later. The commit's secret scan sets `GIT_ATTR_SOURCE`, which came with
  that version.
- **[gitleaks](https://github.com/gitleaks/gitleaks)** — the secret scanner. It is **not** an npm
  dependency (it is a standalone binary), so install it separately:
  - `brew install gitleaks` (macOS)
  - `go install github.com/gitleaks/gitleaks/v8@latest` (Go)
  - or a release binary from <https://github.com/gitleaks/gitleaks/releases>

  The pre-commit hook scans what is staged, and refuses the commit if it finds
  what looks like a secret or the scan fails. It looks for gitleaks in
  `/opt/homebrew/bin`, `/usr/local/bin` and `/usr/bin` only: link an install from
  anywhere else, such as `~/go/bin`, into one of them. The aggregate verification
  chain, which the pre-push hook runs, scans the commits already made with
  `pnpm secrets:scan`. CI runs that scan too, with its own pinned gitleaks. That
  scan refuses a merge of three or more parents, and names it: merge the branches
  one at a time.

  Write a placeholder in an example, and have a test build a token-like value when it
  runs. [The secret scan's rules and exceptions](#the-secret-scans-rules-and-exceptions)
  says where the rules are and how an exception is made.

- **Every checkout builds its own agent tooling.** `pnpm install` runs a `postinstall` that
  builds `agent-tools/dist` and binds the semantic-merge git driver for the repository; a
  linked worktree that has not run `pnpm install` halts merges touching
  `.agent/memory/**/*.md` with a module-resolution error until it is installed.

## First contributor action

Follow the [local usage walkthrough](docs/USAGE.md): install with the frozen
lockfile, build `@engraph/castr`, generate from `examples/local-user.json`, compile
its output and run the positive and negative validation examples. This gives a
bounded, repeatable first action without package publication.

The [Practice bridge](.agent/practice-index.md) leads to the governing directives
and [verification contract](.agent/directives/DEFINITION_OF_DONE.md).
The [Practice bridge](.agent/practice-index.md) routes contributors to current
work, governing authority, implementation evidence and repair ownership. Read
those current records before choosing work or acting on its execution state.

## The secret scan's rules and exceptions

The rules are gitleaks's own, copied into `.rules.gitleaks.toml` at the version that the
file names, which `.gitleaks.toml` reads. The copy has every rule, and leaves out
gitleaks's global exceptions and those of the rule `gcp-api-key`. `validate-drift`, which
runs at each commit and in CI, refuses a copy whose version is not the pinned one. (The
copy is the one that the Open Curriculum Ecosystem uses: the ADR-111 that its header
names is that repository's, and this section stands for it here.)

Every scan names its configuration as `./.gitleaks.toml`, in exactly that form.

Every exception, beyond what a rule itself states in `.rules.gitleaks.toml`, is this
repository's own, in one of two files:

- `.gitleaks.toml`, as an entry held to the rule, and to the file or the exact line, it
  is for;
- `.gitleaksignore`, made when it is first needed, as the exact fingerprint of one
  finding in history that was read and is no secret.

No comment in a file makes an exception. The scan can report a pre-release version in a
lock file. Check that the finding is one, then add one narrow entry to `.gitleaks.toml`,
for that rule, that file and the form of that line.

### Upgrading gitleaks

1. Change the version and its digest in `.claude/hooks/_lib/gitleaks-pin.env`, which CI
   reads, and in `cloud-environment-setup.sh` and `cloud-environment-preflight.sh` of
   `.agent/claude-harness-integrations/`, and change `minVersion` in `.gitleaks.toml`.
2. In `.rules.gitleaks.toml`, put the new version in the line `# gitleaks <version>`, and
   put every rule of `config/gitleaks.toml`, at the new version's tag in gitleaks's
   repository, in place of the rules there. The rules run from the first `[[rules]]` to
   the end of the file, so gitleaks's global exceptions, which stand before them, are left
   out. Before you commit, take out the exceptions of the rule `gcp-api-key` too: its
   `[[rules.allowlists]]` line and the list under it.
3. Compare the two from the first rule on. The command prints one line that gives the
   place, then the lines taken out of `gcp-api-key`, each after a `<`, and nothing else:

   ```bash
   version=$(sed -n 's/^# gitleaks //p' .rules.gitleaks.toml)
   diff <(curl -sSfL "https://raw.githubusercontent.com/gitleaks/gitleaks/v${version}/config/gitleaks.toml" |
     sed -n '/^\[\[rules\]\]$/,$p') <(sed -n '/^\[\[rules\]\]$/,$p' .rules.gitleaks.toml)
   ```

4. Run `pnpm secrets:scan`, and judge each new finding by itself.

`validate-drift` compares the version alone, so whoever reviews a change to
`.rules.gitleaks.toml` runs the command of step 3.

## Quality gate

- `pnpm check` — the full local gate (clean + frozen install + formatting/lint autofixes + checks): secret scan, build, format,
  type-check, lint, dependency/orphan checks, knip, markdownlint, portability, packaging, skills,
  agents, the repo validators, and the full test suite.
- `pnpm check:ci` — clean + frozen install + checks, omitting formatting/lint
  autofixes. It still modifies generated files and dependencies. The pre-push hook
  runs this.
  GitHub CI runs its checks as jobs and requires their `quality-gates` result
  before a pull request can merge to `main`.

Commit messages are linted at commit time (`.husky/commit-msg`: conventional-commits, lowercase
subject, the 7 allowed types `feat`/`fix`/`refactor`/`test`/`docs`/`chore`/`perf`).
