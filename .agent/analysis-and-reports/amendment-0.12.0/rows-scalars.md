# Amendment 0.12.0: rows for scalars, literals and references

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

Clause: SPEC-N-5. A scalar is a string, a number, a boolean or null. Oak's v1 document uses nine
constructs of this group that Appendix B does not answer: `type`, four of its values, a list of
types, `const`, `enum` and `$ref`. The JSON Schema column of each is in `rows-json-schema.md`.

## New text

Ready to paste into Appendix B as a section of its own. The editor gives its number.

### B.x OpenAPI 3.1 and 3.2 to Zod, TypeScript and endpoint definitions: scalars, literals and references

`type` is answered value by value, and has no row of its own. Each row classes its own construct and
no other: a `maximum` or a `description` beside it has its own row. The first five rows are for a
schema that holds none of `const`, `enum`, `$ref`, `anyOf` and `oneOf`. `V` and `W` are strings.

| Row                                                                                | Zod                                                                                                                      | TypeScript                                                       | Endpoint definitions |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- | -------------------- |
| `type: string`                                                                     | Carried: `z.string()`. With `format: uri` beside it, `z.url()` stands in its place (B.3)                                 | Carried: `string`                                                | By companion (Zod)   |
| `type: number`                                                                     | Carried with a declared limit (SPEC-P-9, decimals): `z.number()`                                                         | Carried with a declared limit (SPEC-P-9, decimals): `number`     | By companion (Zod)   |
| `type: boolean`                                                                    | Carried: `z.boolean()`                                                                                                   | Carried: `boolean`                                               | By companion (Zod)   |
| `type: null`                                                                       | Carried: `z.null()`                                                                                                      | Carried: `null`                                                  | By companion (Zod)   |
| `type: [A, B]`, two or more different types among the four above                   | Carried: `z.union([…])` of what each type's own row writes, so `["string", "null"]` is `z.union([z.string(), z.null()])` | Carried: the union of the types, so `string \| null`             | By companion (Zod)   |
| `const: V`, where `type` is `string` or a list that holds it                       | Carried: `z.literal("V")`                                                                                                | Carried: the literal type `"V"`                                  | By companion (Zod)   |
| `enum: [V]`, one value, where `type` is `string` or a list that holds it           | Carried: `z.literal("V")`, as `const: V` is, because both accept that value and no other                                 | Carried: the literal type `"V"`                                  | By companion (Zod)   |
| `enum: [V, W, …]`, all different, where `type` is `string` or a list that holds it | Carried: `z.enum(["V", "W", …])`, in the order of the source                                                             | Carried: the union `"V" \| "W" \| …`, in the order of the source | By companion (Zod)   |
| `$ref` to an entry `N` of `components.schemas`, with no keyword beside it          | Carried as structure: the one constant that holds `N`'s schema, which the module also exports as `components["N"]`       | Carried as structure: `components["schemas"]["N"]`               | By companion (Zod)   |

1. **The order of a list of types is not kept.** It has no meaning, so `["null", "string"]` and
   `["string", "null"]` are written alike, in the order string, number, boolean, null. A list that
   holds one type is written as that type.
2. **The `type` beside a `const` or an `enum` is not written.** Every listed value is a string that
   the `type` accepts, so the `type` refuses nothing more.
3. **A `$ref` is never written as a copy** (SPEC-PR-3). A component that is itself only a `$ref` is
   the one case with a form of its own. It is a definition with its own name, so Zod writes
   `.clone()` of the other's constant, and TypeScript writes the other's name as its type.

These rows say nothing of, and section 12 holds for each:

- `type: integer`, and a list that holds `integer`, `array` or `object`;
- `const` and `enum` with a value that is not a string, with a value the `type` refuses, or in a
  schema that states no `type`;
- an `enum` that is empty or holds one value twice, and `const` and `enum` in one schema;
- `format: uri` in a schema whose `type` is a list, or beside `const` or `enum`;
- a `$ref` to anything but an entry of `components.schemas`, one with a keyword beside it, and one
  that leads back to the schema that holds it.

## What it replaces

Nothing. Appendix B of version 0.11.1 has no row for any of these.

## Evidence

Run on 19 December 2026 at commit `9683f1cb` of the branch `design/model-prototype`, on Oak's v1
document (1.1.1). Test names are under `lib/tests-picture/design/slice/`. The counts come from a walk
of the raw document, and the Zod module writes each form as many times, but for two of the 495: they
are the `propertyNames` of two maps, for which nothing is written (B.2).

| Row                       | Times in Oak's document                        | Tests of the row alone, in `scalar.e2e.test.ts` unless another file is named                                                                                     |
| ------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type: string`            | 495 alone, and 5 with `format: uri`            | Alone, none. `oak-samples.e2e.test.ts` sees a Zod string that changes a text or refuses one                                                                      |
| `type: number`            | 141, of which 9 hold a `maximum`               | "reads number into the model"; "is caught by the samples where a number is a string"                                                                             |
| `type: boolean`           | 17                                             | "reads boolean into the model"                                                                                                                                   |
| `type: null`              | 1                                              | "reads null into the model"; "is caught by the samples where null is undefined"; "is caught by the compiler where null is undefined"                             |
| A list of types           | 8, all `["string", "null"]`                    | "reads string or null into the model". `oak-types.e2e.test.ts`, "is seen: null to undefined", breaks one of the 8                                                |
| `const`                   | 81                                             | "reads const into the model"; "reads const of string or null into the model"                                                                                     |
| `enum` of one value       | 4                                              | `oak-from-zod.e2e.test.ts`, "and each entry of the list is met, so that none outlives its reason": the 4 return as `const`                                       |
| `enum` of several         | 40                                             | `oak-samples.e2e.test.ts`, "accepts more than the listed texts is seen in each schema with a list"; `oak-types.e2e.test.ts`, "is what the document says"         |
| `$ref`                    | 93, each alone: 31 to each of the 3 components | `oak-from-zod.e2e.test.ts`, "with the 93 references to its three named schemas, each by the same name" and "a reference, written as a copy of what it refers to" |
| A component only a `$ref` | None                                           | `write/zod/addresses.integration.test.ts`, "keep a schema that only refers to another apart from it, and one schema of two names one"                            |

**All the rows together, on Oak's document:**

- `oak-samples.e2e.test.ts`, "Zod written of Oak’s document > decides every sample as Ajv does by the
  raw document": 206 schemas, 77,729 samples, 0 disagreements.
- `oak-types.e2e.test.ts`, "has the same type at every address, the same keys and no `any`": 206
  addresses, with and without `exactOptionalPropertyTypes`.
- `oak-from-zod.e2e.test.ts`, "all 206 of them, with no difference that is not in the list".

**What was seen in a run by hand, and no named test shows:**

- _The endpoint definitions hold none of these._ Each was changed throughout Oak's document, one at
  a time (the four types, the list, `const`, `enum`, `$ref`), and the modules were written again. Zod and TypeScript changed every
  time, and the text of the endpoint definitions never did.
- _TypeScript writes a `$ref` as a name._ The module holds `components["schemas"]["N"]` 93 times, 31
  for each component. A copy in its place would be the same type, so the tests of types would pass it.
- _A list of types other than string and null_, such as `["boolean", "number", "null"]`, is written
  as the row says.
- _`enum` beside a list of types_ is written as the row says.

**No evidence:**

- _The limit of `type: number`._ No test holds a number with more digits than a JavaScript number
  keeps. SPEC-P-9 is new text in `vocabulary.md`, and the run's report that it asks for is not
  written. Nor does it cover a number too large for JavaScript: JSON's `1e400` is read as infinity,
  which `z.number()` refuses and the source accepts.
- _Every construct in the list after the rows._ The prototype gives a located rejection for each but
  three: `format: uri` beside a list of string and null is written and tested ("reads uri or null, in
  either order into the model"); a `description` beside a `$ref` is written; and an `enum` that holds a
  value twice is written with the value twice. The last was seen in a run by hand.

## What breaks if the owner says no

Oak's strings, numbers, listed values and references are in these rows. Without them its validators
and types have no stated outcome, which SPEC-PR-2 does not allow, and SPEC-C-1 cannot be
advertised.

## The owner's words

None bears on these rows alone. They follow SPEC-PR-1, SPEC-PR-3 and SPEC-P-9.
