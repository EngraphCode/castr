# Castr

Castr is a schema compiler that transforms data definitions through a canonical
Intermediate Representation (IR). Its existing entry points include OpenAPI
input to generated Zod schemas and endpoint metadata, Zod source parsing, IR
inspection and persistence, OpenAPI writing, and MCP tool projection.

Where Castr is going is stated once, in
[the destination specification](./docs/SPECIFICATION.md); where any other
document in this repository disagrees with it, the specification governs. The
course from the present code to that destination is
[the plan for an AST-only Castr](./.agent/plans/active/ast-only-castr.md).

Castr's first consumer is the Engraph Open Curriculum Ecosystem, which the
specification names. The work is paused until the planning
definitions and skills are in place; the plan says where it stands. No published package is currently planned;
use a local checkout.

## Local quick start

Use Node.js 24.x and the pnpm version declared in `package.json`. See
[CONTRIBUTING.md](./CONTRIBUTING.md) for prerequisites, including the secret
scanner required by repository checks and hooks.

```bash
git clone https://github.com/EngraphCode/castr.git
cd castr
pnpm install --frozen-lockfile
pnpm --filter @engraph/castr build
node lib/dist/cli/index.js --help
mkdir -p lib/tmp
node lib/dist/cli/index.js examples/local-user.json -o lib/tmp/local-user.ts
```

The committed [User fixture](./examples/local-user.json) describes one explicit
closed object: a required, non-empty string `id`. Generated output contains a
`User` Zod schema and endpoint metadata. The [usage walkthrough](./docs/USAGE.md)
compiles the output, executes positive and negative validation examples, and
compares repeated generation. That proof covers this fixture's contract.

## Fidelity contract

Strictness, fail-fast behaviour and semantic fidelity are absolute requirements.
Castr must preserve source-dialect acceptance and processing semantics, including
object retention, stripping and catchalls. Strictness does not authorise closing
an object whose source permits additional properties.

Known silent loss, ignored options and incorrect output are design or
implementation defects requiring repair. An existing export or a green fixture
does not prove every construct on that surface correct.

Castr generates schemas and metadata. Applications compose their own HTTP
transport; see [the integration guide](./docs/OPENAPI-FETCH-INTEGRATION.md).

## Contributing

Start with [CONTRIBUTING.md](./CONTRIBUTING.md), the [Practice bridge](./.agent/practice-index.md)
and the [verification contract](./.agent/directives/DEFINITION_OF_DONE.md). The
bridge routes contributors to current work, governing authority, implementation
evidence and repair ownership.

## Licence

Castr is under the [MIT licence](./LICENSE). Most of the example documents it holds were
written by others: [ATTRIBUTION.md](./ATTRIBUTION.md) names them, and
[the third-party notices](./docs/THIRD_PARTY_NOTICES.md) give their licences and say which
files each licence covers.
