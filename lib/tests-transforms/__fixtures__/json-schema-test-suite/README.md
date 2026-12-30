# JSON Schema's official tests

The tests JSON Schema's own project publishes for those who implement it, copied here so that
Castr's model can be asked each one that applies to Draft 2020-12. They are its files unchanged,
so most also hold tests for other drafts, each case saying which it is for.
[`official-suite/`](../../../tests-picture/design/official-suite/) reads them, and lists by name
each test that does not pass, with why.

`provenance.json` pins each file to the repository, commit and path it was copied from, with its
byte count and SHA-256, in the form [the library](../library/README.md) uses, and
`pnpm --filter @engraph/agent-tools validate-corpus-provenance` recomputes every pin. The licence
is in [the third-party notices](../../../../docs/THIRD_PARTY_NOTICES.md). Never edit or format a
file here.

A later commit is a new copy of every file that holds a test for Draft 2020-12, with a new record
and the list of what does not pass brought up to date.
