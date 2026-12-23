# Amendment 0.12.0: rows for what a document says beside its operations and schemas

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

Clause: SPEC-N-5, new rows in Appendix B. They cover the 16 constructs of document content in Oak's
v1 document, in the Zod, TypeScript and endpoint columns, and `openapi` in the TypeScript column.

The 16 do not share one outcome. All are outside the target in Zod and TypeScript. In the endpoint
definitions eleven are outside the target, four are carried as structure, and one has no evidence.

## New text: document content

### B.x OpenAPI 3.1 and 3.2 to Zod, TypeScript and endpoint definitions: document content

These rows are for what a document says of the API as a whole, and for the tags and security of an
operation. Where a cell says "outside the target", nothing is written there, the model holds the
construct, and the check that shows it is SPEC-G-8, part 1: the whole document returns from the
model.

| Row                                                                                               | Zod                | TypeScript         | Endpoint definitions                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------- | ------------------ | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `info`, and its `title`, `version` and `description`; the document's `externalDocs` and its `url` | Outside the target | Outside the target | Outside the target                                                                                                                                                                                                          |
| The document's `tags`, and a tag's `name`                                                         | Outside the target | Outside the target | Outside the target: an operation's own `tags` have the next row                                                                                                                                                             |
| An operation's `tags`                                                                             | Outside the target | Outside the target | Carried as structure: the endpoint's `tags`, a list of the names (SPEC-E-1). **No evidence**                                                                                                                                |
| The document's `servers`, and a server's `url` that holds no variable                             | Outside the target | Outside the target | Carried as structure: in the `servers` of every endpoint whose operation and path state none, an entry whose `address` is the URL's own text, whose `parts` is that text as one part, and whose `variables` is empty        |
| An operation's `security`, and a security requirement's entry keyed by a security scheme name     | Outside the target | Outside the target | Carried as structure: the endpoint's `security`, a list of requirements, any one of which lets a caller in. Each is a list of `{ scheme, asks }`, all of them needed: `scheme` is the key's own text and `asks` is its list |
| `components.securitySchemes`, and a scheme's `type: http` and `scheme`                            | Outside the target | Outside the target | Outside the target: an endpoint names the scheme it needs, and does not say what kind it is                                                                                                                                 |

## New text: `openapi` in the TypeScript column

To stand in the row for `openapi`, whose Zod and endpoint cells are in `rows-endpoints.md`.

| Row       | TypeScript                                                                                     |
| --------- | ---------------------------------------------------------------------------------------------- |
| `openapi` | Read: it selects the version the document is read as, and nothing is written (Appendix B.1, 6) |

## What it replaces

Nothing. Appendix B of version 0.11.1 has no row for any of these.

## Evidence

Run on 19 December 2026 at commit 9683f1cb of the branch `design/model-prototype`, on Oak's v1
document. Test names are under `lib/tests-picture/design/slice/`.

**The model holds all 16.** `oak-returns.e2e.test.ts`, "with no difference that is not in the list",
passes, and none of its three allowed differences touches these constructs. In the same file, "a tag
of an operation" and "the server" show that losing either is seen.

**What each output says of them.** Each construct was changed or removed in Oak's JSON, one at a
time, the modules were written again, and each was compared with the first as text. This was a run
by hand: except for `security`, no named test shows that Zod and TypeScript are silent.

| Changed in the document                               | Zod       | TypeScript | Endpoint definitions |
| ----------------------------------------------------- | --------- | ---------- | -------------------- |
| `openapi`, from 3.1.0 to 3.1.1                        | Same      | Same       | Same                 |
| `info.title`, `info.version`, `info.description`      | Same      | Same       | Same                 |
| `externalDocs` removed; its `url`                     | Same      | Same       | Same                 |
| The document's `tags` removed; a tag's `name`         | Same      | Same       | Same                 |
| Every operation's `tags` removed                      | Same      | Same       | Same                 |
| `servers` removed; the server's `url`                 | Same      | Same       | Different            |
| Every operation's `security` removed; a scheme's name | Same      | Same       | Different            |
| The scheme's `scheme`, from `bearer` to `basic`       | Same      | Same       | Same                 |
| Every `operationId`, to show that a change is seen    | Different | Different  | Different            |

**By row:**

- **Security.** `proof/boundaries.e2e.test.ts`: "are the same in every output, for each of its 32
  operations" compares it with the raw document, 32 of 32. "are these, over all the operations that
  have one" shows that the endpoint definitions alone state it. "is any one of its requirements, each
  of which needs all its schemes" shows the two lists.
- **Servers.** `write/endpoints/module.unit.test.ts`, "hold every fact of a call", shows the form of
  an entry, for a document that states no server and so has the one at `/`. For Oak's own server the
  evidence is the run by hand: the entry's `address` is the document's `url`. No test compares it
  with the raw document.
- **The kind of scheme.** `type: http` is the only one read. `read/boundary.unit.test.ts`, "a kind of
  security scheme", shows any other refused as `NOT-YET-BUILT`.
- **`openapi`.** The same file, "with the version of its source in the record, and not in what it
  says": two versions give the same model but for that record.

**No evidence: an operation's `tags` in the endpoint definitions.** The prototype leaves them out.
The cell follows the `tags` field of SPEC-E-1. Missing: a writer that writes the field, and a test
that compares it with the raw document.

**Where a draft and the evidence disagree.** SPEC-E-1, in `report-and-endpoints.md`, gives an
endpoint no `servers`, and says an operation's servers are a `NOT-YET-BUILT` rejection. The
prototype writes them. The row above follows the prototype, so SPEC-E-1 needs the field:

```ts
/** Its own, or its path's, or the document's. At least one. */
readonly servers: readonly {
  readonly address: string;
  readonly parts: readonly TemplatePart[];
  readonly name?: string;
  readonly variables: readonly {
    readonly name: string;
    readonly default: string;
    readonly allowed?: readonly string[];
  }[];
}[];
```

## What breaks if the owner says no

- **To the rows as a whole:** a document's title, tags and the rest have no stated outcome, which
  SPEC-PR-2 does not allow, and SPEC-C-1 cannot be advertised.
- **To `servers` in the endpoint definitions:** a client made from them must be told the API's
  address by other means.
- **To the last row as it stands:** he may prefer that an endpoint also says the kind of scheme.
  Today a client reads that it needs `bearerAuth`, and not that this is a bearer token.
