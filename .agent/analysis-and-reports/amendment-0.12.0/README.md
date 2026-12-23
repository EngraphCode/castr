# Drafts of specification 0.12.0

**Status: drafts, not reviewed and not approved.** [The specification](../../../docs/SPECIFICATION.md)
is the text in force, and nothing here changes it. Merging a draft approves nothing: approval is
given in an approver's own words, naming the version (SPEC-CC-2), and no code assumes an answer to
an item that is still open (section 12). The review the drafts wait for is the plan's own, units A3b
to A3e. Comments on a pull request do not take its place.

Each draft speaks as the specification would if the draft were approved. Where one says that a
check is retired or a clause is new, that is proposed and not done. "Decided", in a heading here, means
chosen for the draft, not approved. "Ready to paste" is said to the
author of unit A3a, who makes the drafts one text.

Where the plan's step back A-3 says that the draft "is closed", for these files it means that they are
marked stopped in their status lines and are not patched.

## What comes first

[The plan](../../plans/active/ast-only-castr.md) governs. Under "Order", "State", it says whether
the work is paused, and it gives this order for resuming:

1. **The plan is rewritten.** It is read against the planning definitions, and its part still to do
   is written again.
2. **Wave P-14**, on the branch `design/model-prototype`, from commit `6ef235ae`. It takes up the
   faults that writing these drafts found:
   - **P14a, shapes.** These become faults: branches of a `some` or a `one` that could give different
     values for one input, a piece of a template with no text, and two resources of one identity. The
     faults `dangling`, `content of a range` and `no media type` say where they are. The canonical
     form gives two forms of one number inside `extensions` one form. The name in a step and the name in a component's
     alias have one class and one reason in the list of strings.
   - **P14b, boundaries.** These become faults: a path that does not begin with `/`, two paths alike
     but for the names of their variables, a path variable with no parameter, and a path parameter
     with no variable. An empty `responses` or `servers` becomes a fault, or a list of at least one.
     An entry of `ignored` says which document it is in.
   - **P14c, writers.** Every way into a writer asks `faultsIn` first, and refuses what it finds, with
     its place.
3. **The type reviewer's second look**, with P-14 in the tree. It is at six findings that wave P-13
   was to cure: a fact dropped in silence, string formats that overlap, one fact held twice, values
   without meaning, a hidden `any`, and the boundary typed twice. It also checks that the
   descriptions of servers reach the endpoints, on a document that describes a server.
4. **Unit A3a**, which makes the drafts one text by [joins.md](joins.md). The attacks A3b to A3e
   follow it.

The drafts are not joined before P-14 and the second look, because both can change what the model's
text must say.

## Reading order

1. [model-shapes.md](model-shapes.md), then [model-boundaries.md](model-boundaries.md): the model.
   The other drafts rest on it.
2. [vocabulary.md](vocabulary.md): the words the tables use.
3. [closure-and-proof.md](closure-and-proof.md): how an object is closed, and how the outputs are
   shown to agree.
4. [string-exceptions.md](string-exceptions.md): where text may be read, printed or kept, by name.
5. [surface.md](surface.md), [report-and-endpoints.md](report-and-endpoints.md) and
   [seams.md](seams.md): what a consumer calls, what it is told, and where the code lives.
6. [rows-gap.md](rows-gap.md): the constructs that lack a row. The rows are in
   [rows-scalars.md](rows-scalars.md), [rows-structures.md](rows-structures.md),
   [rows-annotations.md](rows-annotations.md), [rows-document.md](rows-document.md),
   [rows-endpoints.md](rows-endpoints.md) and [rows-json-schema.md](rows-json-schema.md).
7. [checks.md](checks.md), [what-returns.md](what-returns.md) and
   [capability-and-home.md](capability-and-home.md). Section 7 of the last is a question of its own,
   on SPEC-G-2.

**For P-14**, read "What rests on no evidence yet" in model-shapes.md, and "Where the prototype and
this text differ" and "Not shown by anything run" in model-boundaries.md. They describe the prototype
before `6ef235ae`, which cured part of what they list.

**For the present tests**, read section 3 of checks.md. It says what the tests in
`lib/tests-transforms/` do not prove, as read at commit `37587be5`, and it waits for no approval.

## What is owed

- The corrections between drafts, and the figures that moved, are listed in [joins.md](joins.md).
- The evidence is from commits `9683f1cb` and `00dbfafc` of `design/model-prototype`. A3a reads every
  figure again from the last commit there. The branch is not deleted while these drafts cite it.
- model-shapes.md has a marker to fill, under "Evidence": "GAP: the commit that holds the cures named
  below."
- Some rows are marked as having no evidence.
- How Zod is read (SPEC-N-3) is for a later version.
