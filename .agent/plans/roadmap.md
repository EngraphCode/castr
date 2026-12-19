# Castr roadmap

## Current execution

The destination is [the specification](../../docs/SPECIFICATION.md), ratified and changed
only by an approved amendment. The [plan for an AST-only Castr](active/ast-only-castr.md),
approved by the owner on 18 December 2026, is the primary plan and the one statement
of what is next. It is paused at the owner's word of 19 December 2026 until the planning
definitions and skills are in place, and its companion, the
[example-input library](active/example-input-library.md), is paused with it. Both stay in `active/`,
because the plan is still the next work and the one entry point: resuming starts by reading it. No unit in either starts before then.
The plans it replaced are in the [archive](archive/). The
[correction thread](../memory/operational/threads/castr-correction.next-session.md)
owns the next landing. The superseded
[documentation and fidelity correction](archive/castr-documentation-and-fidelity-correction.md)
is archived.

The platform-neutral autonomous-development experiment is paused and its Claude
Routine disabled, owner-confirmed on 6 September 2026. Dependency eligibility
confers no scheduled execution authority. Small interactive repair PRs merge when
their current-head checks, reviews and ruleset conditions hold.

## Full JSON Schema support

**Committed roadmap outcome; pending implementation and proof.** The owner
confirmed full JSON Schema support on 8 September 2026. Callers must be able to
use standalone JSON Schema as a complete input and output format through Castr's
public API and CLI, without constructing an OpenAPI document.

This milestone belongs to **Q-12 / Tranche 05 (JSON Schema)** in the
[proof programme](proof-programme/parent-plan.md#slice-briefs), together with its
value-contract foundation and public-surface proof tranches. The parent owns
execution order and promotion into concrete slices.

Acceptance requires all of the following:

- **Explicit dialect coverage:** complete input and output support for Draft
  2020-12 and Draft-07, with a standards-derived dialect, vocabulary and keyword
  inventory. Record decisions for other published dialects, including 2019-09,
  before making a broader support claim. A reduced keyword profile must not be
  presented as full support.
- **Complete semantics:** preserve every valid construct of each committed
  dialect through parsing, IR persistence and writing. Cover boolean and empty
  schemas; every legal recursive schema position; object, array, numeric and
  string constraints; composition and conditionals; evaluated-location semantics;
  annotations; and dialect-correct format and content behaviour. Preserve the
  source's additional-property semantics.
- **References and vocabularies:** preserve resource identity, base URIs,
  definitions, local and external references, anchors and dynamic/recursive
  scope where the dialect defines them. Make dialect selection, vocabulary
  requirements, extension handling and reference resolution explicit, with
  bounded, injected I/O and actionable diagnostics. Unrecognised required
  vocabularies must fail without partial IR or output. A same-dialect operation
  that can preserve an unresolved reference together with its base and resource
  identity must do so; an operation that requires dereferencing must fail
  atomically and contextually when the target is unavailable.
- **Usable public entry points:** expose and document standalone parsing and
  writing through supported package exports and CLI operations. Prove the built
  API and CLI from a local checkout or packed artefact, including types,
  successful conversions, invalid-input failures and diagnostics. The supported
  workflow is a local checkout or packed artefact; package publication is not
  planned.
- **Losslessness and pair compatibility:** prove same-dialect semantic round
  trips, IR serialisation/deserialisation and deterministic output. Dialect
  migrations must be explicit, never silent upgrades or downgrades. For
  cross-dialect and cross-format conversions, implement every representable
  mapping and report genuinely impossible target mappings explicitly.
  Unimplemented semantics remain defects; they are not justified exclusions
  or permission for silent narrowing, widening or dropped content.
- **Behavioural conformance:** run the official JSON Schema Test Suite through
  Castr's transformations, comparing source and emitted-schema validation
  outcomes with dialect-appropriate independent validators such as AJV.
  Supplement it with specification-derived cases, adversarial and real-world
  fixtures, and separate annotation/persistence assertions. Keep validator
  coercion, default insertion and property removal disabled for acceptance-set
  comparisons. Tests must constrain behaviour, not configuration tables.

Internal parser/writer functions, AJV dependency declarations and passing
subsets are supporting evidence only. This milestone is complete when the
public workflows, full dialect inventories, behavioural proofs and support
documentation agree, under the
[verification contract](../directives/DEFINITION_OF_DONE.md).

## Supporting research

The dated [Castr and tRPC comparison](../research/castr-versus-trpc-2026-09-08.md)
examines compiler fidelity, runtime responsibilities and possible companion
integration. It separates inspected implementation from ratified requirements
and proposals; it does not add implementation scope or alter the execution queue.

The [RDF, JSON-LD and YAML-LD standards research](../research/rdf-jsonld-yamlld-standards-and-contract-boundaries-2026-09-08.md)
records the standards position checked on 8 September 2026 and graph-projection proof
requirements. The [Castr direction](../research/castr-future-direction-application-contract-compiler-2026-08-21.md)
and [candidate graph-system direction](../research/semantic-graph-contract-system-future-direction-2026-08-21.md)
are reconciled to the ratified application-contract boundary and longstanding replacement
principle. Graph interpretation belongs outside Castr; any advertised interoperation
requires the separate certificates in conditional Tranche 09G. This is supporting research,
not a plan promotion, native graph-format commitment or change to full JSON Schema scope.

## Retained work and lifecycle

- The [proof programme](proof-programme/parent-plan.md) remains unfinished; its
  queue and original acceptance remain authoritative.
- The [loop review](archive/proof-programme-loop-review.md), archived, has completed R1–R6
  rows; C09 must verify the original evidence and stage its lifecycle completion.
  It is not the primary active plan.
- [Paused workstreams](current/paused/README.md) retain their named obligations;
  the [transplant tracker](transplant/README.md) records the stopped wholesale
  transplant. Parity remains an intent without authorising a renewed transplant.
- [Future plans](future/) retain all ten strategic obligations, subject
  to their actual promotion triggers and the commission's exclusions.
- [Completion staging](current/complete/) and [archive](archive/)
  preserve evidence; a status changes only when its original acceptance is proven.

The former milestone/status narrative is [conserved verbatim](../memory/operational/archive/correction-entry-paths-2026-09-06.md).
C09 reconciles its remaining obligations against actual main evidence rather than
silently dropping historical intentions or treating historical commands as current.
