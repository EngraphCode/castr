# The rows Appendix B lacks for Oak's v1 document

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

Clause: SPEC-N-5. This is the work list for the five files of rows (A2d to A2h). It proposes no
text for the specification.

## The counts

Oak's v1 document (1.1.1) uses **74** constructs, as the plan says. Appendix B of version 0.11.1
holds **20** rows, as the plan says. Oak uses 18 of them. The two it does not use are `parameters`
of a path item, and `responses` keyed by a range or `default`.

The output columns are four: Zod, TypeScript, JSON Schema and endpoint definitions. Appendix B has
no JSON Schema column yet, so every one of the 74 has at least one gap.

| What Appendix B holds for the construct                       | Constructs |
| ------------------------------------------------------------- | ---------- |
| Zod, TypeScript and endpoint definitions; JSON Schema missing | 5          |
| TypeScript only                                               | 25         |
| Nothing                                                       | 44         |
| All                                                           | 74         |

A gap is one construct in one column. There are 256, and each belongs to one unit.

| Unit | Writes                                              | Constructs | Zod | TypeScript | JSON Schema | Endpoints | Gaps |
| ---- | --------------------------------------------------- | ---------- | --- | ---------- | ----------- | --------- | ---- |
| A2d  | Scalars, literals, references                       | 9          | 9   | 9          | 0           | 9         | 27   |
| A2e  | Objects, arrays, choices, bounds                    | 10         | 10  | 10         | 0           | 10        | 30   |
| A2f  | Annotations, in all columns                         | 9          | 8   | 8          | 9           | 8         | 33   |
| A2g  | Document structure and document content             | 42         | 42  | 17         | 0           | 42        | 101  |
| A2h  | The JSON Schema column, for all but the annotations | 65         | 0   | 0          | 65          | 0         | 65   |
| All  |                                                     |            | 69  | 44         | 74          | 69        | 256  |

## How the list was made

`pnpm picture` prints the count ("74") and names only the 24 constructs that are not right today.
The other 50 names come from the same data, by the functions that command calls. From `lib`:

```sh
pnpm exec tsx --input-type=module -e "
import { loadDefinition } from './tests-picture/rows/definitions.ts';
import { pictureRows } from './tests-picture/rows/picture-rows.ts';
import { DOCUMENTS } from './tests-picture/documents/documents.ts';
import { readDocument } from './tests-picture/documents/run-documents.ts';
import { rowsUsedBy } from './tests-picture/documents/rows-used.ts';
const { rows } = pictureRows(loadDefinition);
const ids = new Set(rows.map((row) => row.id));
const { used } = rowsUsedBy(readDocument(DOCUMENTS[0]), ids);
for (const row of rows) if (used.has(row.id)) console.log(row.id);
"
```

It prints 74 lines, and the document states nothing that is not a row of the picture. Which row of
Appendix B answers each construct, and which unit takes each gap, was then decided by reading.

## Four readings the units rely on

1. **A container is answered by the row of its entry.** `openapi: paths` has no row of its own; the
   row "`paths`, an entry keyed by a path template" names it. The same holds for `components`,
   `components.schemas`, `parameters`, `responses`, `content` and `headers`.
2. **`type` and `format` are answered value by value.** Oak's one format is `uri`, always on a
   `type: string`, so `format` has its row. `type` needs its six values and the list of types, and
   no more: A2d writes four values and the list, A2e writes `array` and `object`.
3. **The descriptions and summary of an operation, parameter, response and header are annotations.**
   They go to A2f, whose share is every column. A2g's share in the plan names no TypeScript column.
4. **The 17 TypeScript gaps of A2g** are `openapi` and the 16 constructs of document content. The
   plan gives A2g the Zod and endpoint columns only, and no other unit would write these.
   `openapi` is of the class "read". For the 16, the picture proposes "outside the target", which
   by the new rule 5 of Appendix B.1 (`vocabulary.md`) needs a named check that the model holds them.

## The list

"row" means Appendix B holds it. A unit's name means there is a gap, and that unit writes it. The
last column gives the opening words of the row Appendix B has.

### Scalars, literals and references

| Construct                      | Zod | TypeScript | JSON Schema | Endpoints | The row it has |
| ------------------------------ | --- | ---------- | ----------- | --------- | -------------- |
| $ref                           | A2d | A2d        | A2h         | A2d       | none           |
| type                           | A2d | A2d        | A2h         | A2d       | none           |
| const                          | A2d | A2d        | A2h         | A2d       | none           |
| enum                           | A2d | A2d        | A2h         | A2d       | none           |
| format                         | row | row        | A2h         | row       | `format: uri`  |
| type: boolean                  | A2d | A2d        | A2h         | A2d       | none           |
| type: null                     | A2d | A2d        | A2h         | A2d       | none           |
| type: number                   | A2d | A2d        | A2h         | A2d       | none           |
| type: string                   | A2d | A2d        | A2h         | A2d       | none           |
| format: uri                    | row | row        | A2h         | row       | `format: uri`  |
| a list of types (`type: [..]`) | A2d | A2d        | A2h         | A2d       | none           |

### Objects, arrays, choices and bounds

| Construct                                     | Zod | TypeScript | JSON Schema | Endpoints | The row it has            |
| --------------------------------------------- | --- | ---------- | ----------- | --------- | ------------------------- |
| items                                         | A2e | A2e        | A2h         | A2e       | none                      |
| properties                                    | A2e | A2e        | A2h         | A2e       | none                      |
| anyOf                                         | A2e | A2e        | A2h         | A2e       | none                      |
| oneOf                                         | A2e | A2e        | A2h         | A2e       | none                      |
| maximum                                       | A2e | A2e        | A2h         | A2e       | none                      |
| minItems                                      | A2e | A2e        | A2h         | A2e       | none                      |
| required                                      | A2e | A2e        | A2h         | A2e       | none                      |
| type: array                                   | A2e | A2e        | A2h         | A2e       | none                      |
| type: object                                  | A2e | A2e        | A2h         | A2e       | none                      |
| `additionalProperties: false`                 | A2e | A2e        | A2h         | A2e       | none                      |
| a map: `additionalProperties` with a schema   | row | row        | A2h         | row       | `additionalProperties: S` |
| a map: a `propertyNames` that refuses no name | row | row        | A2h         | row       | `propertyNames: K`        |

### Annotations

| Construct              | Zod | TypeScript | JSON Schema | Endpoints | The row it has |
| ---------------------- | --- | ---------- | ----------- | --------- | -------------- |
| title                  | A2f | A2f        | A2f         | A2f       | none           |
| description            | A2f | A2f        | A2f         | A2f       | none           |
| default                | row | row        | A2f         | row       | `default: D`   |
| schema: example        | A2f | A2f        | A2f         | A2f       | none           |
| operation: description | A2f | A2f        | A2f         | A2f       | none           |
| operation: summary     | A2f | A2f        | A2f         | A2f       | none           |
| parameter: description | A2f | A2f        | A2f         | A2f       | none           |
| response: description  | A2f | A2f        | A2f         | A2f       | none           |
| header: description    | A2f | A2f        | A2f         | A2f       | none           |

### Document structure

| Construct                                         | Zod | TypeScript | JSON Schema | Endpoints | The row it has                          |
| ------------------------------------------------- | --- | ---------- | ----------- | --------- | --------------------------------------- |
| openapi: components                               | A2g | row        | A2h         | A2g       | `components.schemas`                    |
| openapi: openapi                                  | A2g | A2g        | A2h         | A2g       | none                                    |
| openapi: paths                                    | A2g | row        | A2h         | A2g       | `paths`, an entry                       |
| components: schemas                               | A2g | row        | A2h         | A2g       | `components.schemas`                    |
| components: an entry keyed by a component name    | A2g | row        | A2h         | A2g       | `components.schemas`                    |
| paths: an entry keyed by a path template          | A2g | row        | A2h         | A2g       | `paths`, an entry                       |
| path-item: get                                    | A2g | row        | A2h         | A2g       | A path item's operation                 |
| path-item: post                                   | A2g | row        | A2h         | A2g       | A path item's operation                 |
| operation: operationId                            | A2g | row        | A2h         | A2g       | `operationId`                           |
| operation: parameters                             | A2g | row        | A2h         | A2g       | A parameter's `name`                    |
| operation: requestBody                            | A2g | row        | A2h         | A2g       | `requestBody`                           |
| operation: responses                              | A2g | row        | A2h         | A2g       | `responses`, an entry keyed by an exact |
| parameter: in: path                               | A2g | row        | A2h         | A2g       | A parameter's `name`                    |
| parameter: in: query                              | A2g | row        | A2h         | A2g       | A parameter's `name`                    |
| parameter: name                                   | A2g | row        | A2h         | A2g       | A parameter's `name`                    |
| parameter: required                               | A2g | row        | A2h         | A2g       | A parameter's `required`                |
| parameter: required: true                         | A2g | row        | A2h         | A2g       | A parameter's `required`                |
| parameter: schema                                 | A2g | row        | A2h         | A2g       | A parameter's `schema: S`               |
| request-body: content                             | A2g | row        | A2h         | A2g       | `requestBody`                           |
| request-body: required                            | A2g | row        | A2h         | A2g       | `requestBody`                           |
| content: an entry keyed by a media type           | A2g | row        | A2h         | A2g       | `content`, an entry                     |
| media-type: schema                                | A2g | row        | A2h         | A2g       | A media type's `schema: S`              |
| responses: an entry keyed by an exact status code | A2g | row        | A2h         | A2g       | `responses`, an entry keyed by an exact |
| response: content                                 | A2g | row        | A2h         | A2g       | A response's `content`                  |
| response: headers                                 | A2g | row        | A2h         | A2g       | A response's `headers`                  |
| header: schema                                    | A2g | row        | A2h         | A2g       | A response header's `schema: S`         |

### Document content, which no output but the returned document holds

| Construct                                                      | Zod | TypeScript | JSON Schema | Endpoints | The row it has |
| -------------------------------------------------------------- | --- | ---------- | ----------- | --------- | -------------- |
| openapi: externalDocs                                          | A2g | A2g        | A2h         | A2g       | none           |
| openapi: info                                                  | A2g | A2g        | A2h         | A2g       | none           |
| openapi: servers                                               | A2g | A2g        | A2h         | A2g       | none           |
| openapi: tags                                                  | A2g | A2g        | A2h         | A2g       | none           |
| info: description                                              | A2g | A2g        | A2h         | A2g       | none           |
| info: title                                                    | A2g | A2g        | A2h         | A2g       | none           |
| info: version                                                  | A2g | A2g        | A2h         | A2g       | none           |
| server: url                                                    | A2g | A2g        | A2h         | A2g       | none           |
| components: securitySchemes                                    | A2g | A2g        | A2h         | A2g       | none           |
| operation: security                                            | A2g | A2g        | A2h         | A2g       | none           |
| operation: tags                                                | A2g | A2g        | A2h         | A2g       | none           |
| external-documentation: url                                    | A2g | A2g        | A2h         | A2g       | none           |
| tag: name                                                      | A2g | A2g        | A2h         | A2g       | none           |
| security-scheme: scheme                                        | A2g | A2g        | A2h         | A2g       | none           |
| security-scheme: type: http                                    | A2g | A2g        | A2h         | A2g       | none           |
| security-requirement: an entry keyed by a security scheme name | A2g | A2g        | A2h         | A2g       | none           |
