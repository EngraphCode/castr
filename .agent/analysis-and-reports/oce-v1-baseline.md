# What Oak's v1 document breaks in OCE, before Castr is involved

A baseline for the rehearsal of OCE on Castr: the Open Curriculum Ecosystem (OCE) run on Oak's
v1 OpenAPI document with its present generators. A failure listed here belongs to the move to
v1, so a later run on Castr's output does not count it against Castr.

## Result

| Run                        | Tasks passed | Type errors     | Test files failing |
| -------------------------- | ------------ | --------------- | ------------------ |
| OCE unchanged, the control | 100 of 100   | 0               | 0                  |
| OCE on the v1 document     | 89 of 100    | 43, in 16 files | 119                |

Two facts about v1 cause every failure:

1. **One operation has no 200 response.** `GET /lessons/{lesson}/assets/{type}` answers 302.
   OCE's generator indexes `[200]` on every GET
   (`packages/sdks/oak-sdk-codegen/code-generation/typegen/paths/path-generators.ts:136`), so the
   generated `path-parameters.ts` has one type error.
2. **The response schemas lost their names.** OCE's former document names 33 component schemas.
   v1 names 3, all of them errors, and writes the rest inline. OCE's curriculum SDK reads schemas
   by those names.

## What ran

- **OCE:** `SHA:92c558e8`, in a local clone whose push address is disabled. Node 26.14.0, pnpm
  12.17.0, Turbo 2.11.14.
- **The v1 document:** Castr's corpus file `oak-curriculum-api-v1-1.1.1.json`, SHA-256
  `dffc32cadece5e6e0afc6690b01d98d580d5143dc07963eb304c10d3763e9232`, put in place of OCE's
  `schema-cache/api-schema-original.json`.
- **One other change:** `/changelog` and `/changelog/latest` left `DEFERRED_PATHS` in
  `excluded-paths.ts`, because v1 does not have them and generation throws on an absent path.
  The two check-restricted paths stay deferred, so this run says nothing about them.
- **Command, in both runs:**
  `pnpm exec turbo run build type-check test --continue --cache=local:rw`.
- **When:** v1 from 2026-12-18T23:00:26Z to 23:01:18Z; the control ended 2026-12-18T23:02:46Z.
  The machine was under other load, and part of each run came from the local cache.

Generation itself exits 0 on v1. `turbo run sdk-codegen` does not, because its task graph also
builds the generated package, which has the error in cause 1.

## Type errors, by file

Cause 1 accounts for 1 error and cause 2 for 42. Of those 42, 13 name a missing schema
(TS2339) and 29 follow from a type that was lost with it (TS7006, TS18046).

| Workspace            | File                                                              | Errors | Code and line                                               |
| -------------------- | ----------------------------------------------------------------- | ------ | ----------------------------------------------------------- |
| `sdk-codegen`        | `src/types/generated/api-schema/path-parameters.ts`               | 1      | TS2339 at 139                                               |
| `curriculum-sdk`     | `src/lesson-resource-helpers.ts`                                  | 2      | TS2339 at 21, 24                                            |
| `curriculum-sdk`     | `src/mcp/aggregated-asset-download/execution.ts`                  | 2      | TS2339 at 70; TS7006 at 155                                 |
| `curriculum-sdk`     | `src/mcp/ontology-data.ts`                                        | 2      | TS2339 at 28; TS7006 at 70                                  |
| `curriculum-sdk`     | `src/response-augmentation.ts`                                    | 2      | TS2339 at 30; TS7006 at 70                                  |
| `curriculum-sdk`     | `src/types/search-response-guards.ts`                             | 5      | TS2339 at 11, 14, 17, 20, 85                                |
| `curriculum-sdk`     | `src/mcp/aggregated-asset-download/execution.integration.test.ts` | 1      | TS2339 at 20                                                |
| `curriculum-sdk`     | `src/mcp/ontology-data.unit.test.ts`                              | 2      | TS2339 at 20; TS7006 at 22                                  |
| `curriculum-sdk`     | `src/schema-conformance.unit.test.ts`                             | 1      | TS2339 at 15                                                |
| `search-cli`         | `src/adapters/api-supplementation.ts`                             | 1      | TS7006 at 80                                                |
| `search-cli`         | `src/lib/indexing/document-transform-helpers.ts`                  | 9      | TS7006 at 65, 83, 87, 92, 96, 100, 216; TS18046 at 193, 195 |
| `search-cli`         | `src/lib/indexing/document-transforms.ts`                         | 2      | TS7006 at 82, 121                                           |
| `search-cli`         | `src/lib/indexing/ingest-harness.unit.test.ts`                    | 1      | TS7006 at 116                                               |
| `search-cli`         | `src/lib/indexing/semantic-summary-generator.ts`                  | 8      | TS7006 at 33, 38, 45, 50, 56, 104, 105, 109                 |
| `search-cli`         | `src/lib/indexing/sequence-bulk-helpers.ts`                       | 1      | TS7006 at 60                                                |
| `oak-curriculum-hub` | `app/lesson/[slug]/page.tsx`                                      | 3      | TS7006 at 47, 48, 52                                        |

The eight missing names these errors report are `AllSubjectsResponseSchema`,
`LessonAssetsResponseSchema`, `LessonSummaryResponseSchema`,
`QuestionsForKeyStageAndSubjectResponseSchema`, `SequenceUnitsResponseSchema`,
`SubjectAssetsResponseSchema`, `SubjectResponseSchema` and `UnitSummaryResponseSchema`.

## Uses the compiler does not report

Three more names are read through `curriculumSchemas`, whose type is a `Record<string, z.ZodType>`,
so a missing name compiles. All three are absent from the built module on v1, and
`isTranscriptResponse`, when called, throws. No test failed on them:

- `AllKeyStageAndSubjectUnitsResponseSchema`, `search-response-guards.ts:37`
- `KeyStageSubjectLessonsResponseSchema`, `search-response-guards.ts:45`
- `TranscriptResponseSchema`, `search-response-guards.ts:49`

## Failing tasks

| Workspace                            | build  | type-check | test                 |
| ------------------------------------ | ------ | ---------- | -------------------- |
| `sdk-codegen`                        | fails  | fails      | passes, 106 files    |
| `curriculum-sdk`                     | fails  | fails      | 24 of 59 files fail  |
| `graph-corpus-sdk`                   | passes | passes     | 5 of 14 files fail   |
| `search-cli`                         | passes | fails      | 43 of 111 files fail |
| `oak-curriculum-mcp-streamable-http` | passes | passes     | 47 of 122 files fail |
| `oak-curriculum-hub`                 | fails  | fails      | passes, 46 files     |

The HTTP server's build and type-check pass on v1 while 47 of its test files cannot load. Its
build is therefore no evidence that it runs on v1.

## Test files that fail because the names are gone (107)

Most fail while loading, so none of their tests ran. The first modules to throw are
`lesson-resource-helpers.ts:21`, `response-augmentation.ts:30` and `ontology-data.ts:28`, all in
`curriculum-sdk`. **The count is a floor for v1's effect:** what these files would report once
they load is unknown.

### `curriculum-sdk` (17)

- `src/client/client.integration.test.ts`
- `src/client/middleware/response-augmentation.integration.test.ts`
- `src/index.unit.test.ts`
- `src/lesson-resource-helpers.unit.test.ts`
- `src/mcp/aggregated-asset-download/execution.integration.test.ts`
- `src/mcp/aggregated-curriculum-model/execution.unit.test.ts`
- `src/mcp/aggregated-fetch/execution.integration.test.ts`
- `src/mcp/all-resources.unit.test.ts`
- `src/mcp/curriculum-model-data.unit.test.ts`
- `src/mcp/ontology-data.unit.test.ts`
- `src/mcp/universal-tools-executor.integration.test.ts`
- `src/mcp/universal-tools.integration.test.ts`
- `src/mcp/universal-tools.unit.test.ts`
- `src/mcp/universal-tools/aggregated-flat-zod-schema.integration.test.ts`
- `src/response-augmentation.unit.test.ts`
- `src/schema-conformance.unit.test.ts`
- `src/validation/response-validators.unit.test.ts`

### `search-cli` (43)

- `evaluation/analysis/benchmark-entry.integration.test.ts`
- `evaluation/analysis/benchmark-lessons.integration.test.ts`
- `evaluation/analysis/benchmark-query-runner-lessons.integration.test.ts`
- `evaluation/validation/validate-ground-truth.unit.test.ts`
- `src/adapters/bulk-data-adapter.unit.test.ts`
- `src/adapters/bulk-lesson-transformer.unit.test.ts`
- `src/adapters/bulk-rollup-builder.unit.test.ts`
- `src/adapters/bulk-sequence-transformer.unit.test.ts`
- `src/adapters/bulk-thread-transformer.unit.test.ts`
- `src/adapters/category-supplementation.unit.test.ts`
- `src/adapters/extraction-field-integrity.integration.test.ts`
- `src/adapters/fetch-category-map.integration.test.ts`
- `src/adapters/hybrid-data-source.integration.test.ts`
- `src/adapters/sdk-api-methods.integration.test.ts`
- `src/adapters/sdk-safe-get.unit.test.ts`
- `src/cli/admin/register-meta-cmd.unit.test.ts`
- `src/cli/admin/shared/with-verified-bulk-data.integration.test.ts`
- `src/cli/shared/validators.unit.test.ts`
- `src/lib/elasticsearch/setup/ingest-cli-args.unit.test.ts`
- `src/lib/hybrid-search/reranking-query-builders.unit.test.ts`
- `src/lib/hybrid-search/rrf-query-builders.unit.test.ts`
- `src/lib/hybrid-search/rrf-query-helpers.unit.test.ts`
- `src/lib/index-batch-generator.unit.test.ts`
- `src/lib/index-batch-helpers.unit.test.ts`
- `src/lib/indexing/builder-field-integrity.integration.test.ts`
- `src/lib/indexing/bulk-ingestion.integration.test.ts`
- `src/lib/indexing/bulk-ops-field-integrity.integration.test.ts`
- `src/lib/indexing/category-wiring.integration.test.ts`
- `src/lib/indexing/cross-stage-field-integrity.integration.test.ts`
- `src/lib/indexing/document-transform-helpers.unit.test.ts`
- `src/lib/indexing/document-transforms.unit.test.ts`
- `src/lib/indexing/fetch-all-lessons.unit.test.ts`
- `src/lib/indexing/ingest-harness.unit.test.ts`
- `src/lib/indexing/lesson-materials.unit.test.ts`
- `src/lib/indexing/lesson-planning-snippets.unit.test.ts`
- `src/lib/indexing/pattern-config-validator.unit.test.ts`
- `src/lib/indexing/restricted-lesson-exclusion.integration.test.ts`
- `src/lib/indexing/run-versioned-ingest.integration.test.ts`
- `src/lib/indexing/semantic-summary-generator.unit.test.ts`
- `src/lib/indexing/sequence-document-builder.unit.test.ts`
- `src/lib/indexing/thread-and-pedagogical-extractors.unit.test.ts`
- `src/lib/indexing/unit-lesson-count-correctness.integration.test.ts`
- `src/lib/search-quality/ground-truth/index.unit.test.ts`

### `oak-curriculum-mcp-streamable-http` (47)

- `src/app/agent-discovery-link-header.integration.test.ts`
- `src/app/core-endpoints.integration.test.ts`
- `src/app/health-endpoints.integration.test.ts`
- `src/app/oauth-and-caching-setup.unit.test.ts`
- `src/asset-download/asset-download-route.integration.test.ts`
- `src/asset-download/asset-download-url-factory.unit.test.ts`
- `src/auth-routes.integration.test.ts`
- `src/auth/public-resources.unit.test.ts`
- `src/canonical-forwarded-headers.integration.test.ts`
- `src/canonical-origin.integration.test.ts`
- `src/carousel-assets.integration.test.ts`
- `src/check-mcp-client-auth.di.integration.test.ts`
- `src/clerk-public-surface.integration.test.ts`
- `src/conditional-clerk-middleware.integration.test.ts`
- `src/conditional-clerk-middleware.unit.test.ts`
- `src/dev-boot-without-observability.integration.test.ts`
- `src/handlers-mcp-span.integration.test.ts`
- `src/handlers-observability.integration.test.ts`
- `src/handlers-resource-read-observation.integration.test.ts`
- `src/handlers-tool-registration.integration.test.ts`
- `src/handlers.integration.test.ts`
- `src/logging/logging.unit.test.ts`
- `src/mcp-head-app-version.integration.test.ts`
- `src/mcp-registry/server-json.integration.test.ts`
- `src/mcp-router.integration.test.ts`
- `src/no-html-surface.integration.test.ts`
- `src/oak-ds-static.integration.test.ts`
- `src/oak-under-the-hood/oak-under-the-hood-tool.integration.test.ts`
- `src/observe-resource-reads.integration.test.ts`
- `src/openai-domain-verification.integration.test.ts`
- `src/protocol-revision-era.integration.test.ts`
- `src/register-resources-observability.integration.test.ts`
- `src/register-resources.integration.test.ts`
- `src/registration-proof/current-source-guidance-registration-evidence.unit.test.ts`
- `src/robots-txt.integration.test.ts`
- `src/security-config.integration.test.ts`
- `src/security-headers.integration.test.ts`
- `src/served-surface/filter-guidance-content.unit.test.ts`
- `src/served-surface/served-surface-dormant-absence.integration.test.ts`
- `src/served-surface/served-surface-registration.integration.test.ts`
- `src/served-surface/served-surface.unit.test.ts`
- `src/served-surface/widget-uri-parity.integration.test.ts`
- `src/server.unit.test.ts`
- `src/tool-auth-checker.unit.test.ts`
- `src/tool-executor-factory.unit.test.ts`
- `src/tool-handler-with-auth.integration.test.ts`
- `src/tool-handler-with-auth.unit.test.ts`

## Test files that fail only because a build step was skipped (12)

`sdk-codegen`'s build copies its JSON data into `dist` after the type-check. Cause 1 stops the
build before that step, and these files then cannot find `graph-corpus/data.json`. With the copy
step run by hand they all pass.

### `graph-corpus-sdk` (5)

- `src/curriculum/graph-corpus.integration.test.ts`
- `src/curriculum/keyword-view.integration.test.ts`
- `src/curriculum/misconception-view.integration.test.ts`
- `src/curriculum/prior-knowledge-statements.integration.test.ts`
- `src/curriculum/thread-progressions-view.integration.test.ts`

### `curriculum-sdk`, data file only (7)

- `src/mcp/agent-support-tool-metadata.unit.test.ts`
- `src/mcp/aggregated-keyword-graph.integration.test.ts`
- `src/mcp/aggregated-misconception-graph.integration.test.ts`
- `src/mcp/aggregated-prior-knowledge-graph.integration.test.ts`
- `src/mcp/aggregated-thread-progressions.integration.test.ts`
- `src/mcp/documentation-resources.unit.test.ts`
- `src/mcp/tool-guidance-data.unit.test.ts`

## What this does not show

- Whether the served responses match v1: no call was made to any API.
- End-to-end, UI and lint results: the command does not run them. The commit hook's lint
  stopped at cause 1's build error, before it linted the generated package.
