# Example-input library

Input documents that other projects publish, copied here so that Castr can be tried on more
than Oak's document. [The plan](../../../../.agent/plans/active/example-input-library.md) says
what is taken and under which rules.

The library is not a corpus. A corpus is the documents a capability is proved against, and
[the specification](../../../../docs/SPECIFICATION.md) names those. Nothing reads these files
yet but the validator.

## How a file is pinned

Each source has one directory, with a `provenance.json` of its own. Each entry names the
file, the repository, commit and path it was copied from, its byte count and SHA-256, and the
headings under which its licence and its authors are given in
[the third-party notices](../../../../docs/THIRD_PARTY_NOTICES.md) and
[ATTRIBUTION.md](../../../../ATTRIBUTION.md). An entry is one of two kinds:

- `openapi`: a whole document. Its own `openapi` field is checked against the record.
- `fragment`: a file a pinned document refers to, and not a document itself. Only its bytes
  are checked.

`pnpm --filter @engraph/agent-tools validate-corpus-provenance` recomputes every pin, fails on
a file here that is not pinned, and prints how many documents the library holds by version and
source. The files are the bytes their authors published: never edit or format one.

## Adding a source

Name the source in `LIBRARY_SOURCES`, in
`agent-tools/src/validators/corpus-provenance/validate-corpus-provenance-helpers.ts`. The
validator fails when a source named there is missing, and when one here is not named there.

Read the licence of the repository whose authors wrote the files, at the commit being pinned.
Before staging them, run
`gitleaks dir --redact=100 --ignore-gitleaks-allow --config ./.gitleaks.toml <folder>` over
the files, from the repository root, since a secret found after the commit stays in history.
Take input documents only: no test, expectation or expected output is copied.
