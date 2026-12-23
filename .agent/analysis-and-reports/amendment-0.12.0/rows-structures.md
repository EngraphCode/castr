# Amendment 0.12.0: rows for objects, arrays, choices and bounds

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

Clause: SPEC-N-5. This file gives the rows Appendix B lacks for ten constructs of Oak's v1
document: `type: object`, `properties`, `required`, `additionalProperties: false`,
`type: array`, `items`, `minItems`, `maximum`, `anyOf` and `oneOf`. It covers the Zod,
TypeScript and endpoint columns. The JSON Schema column is in `rows-json-schema.md`.

## New text

A new part of Appendix B. The number after "B." is set when the parts are put together.

### B.x OpenAPI 3.1 and 3.2 to Zod, TypeScript and endpoint definitions: objects, arrays, choices and bounds

Each row classes its own keyword and no other. "The Zod of `S`" and "the type of `S`" are
what Castr writes for the schema `S` by the rows for a schema. The endpoint definitions hold
no schema: they hold the path, method, statuses and media types that lead to the Zod schema,
which is the companion.

**Objects.** These rows are for a schema whose `type` is `object` and no other type, and
which holds no `anyOf` and no `oneOf`. `N` is a key of `properties` and `S` its schema. An
_inherited name_ is one that JavaScript finds in every object, such as `constructor` or
`toString`. The rows for `required` are for an `N` of the first case.

| Row                                                                                                              | Zod                                                                                                                                                                                           | TypeScript                                                                                                                                                                                                                                  | Endpoint definitions                          |
| ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `type: object`                                                                                                   | Carried: `z.strictObject({…})`, with one property for each key of `properties`. An object that states no policy for unknown keys is written the same way, once Castr has closed it (SPEC-P-1) | Carried: an object type, with one property for each key of `properties`                                                                                                                                                                     | By companion (Zod)                            |
| `properties`, an entry `N: S`, where `N` is neither `__proto__` nor an inherited name that `required` leaves out | Carried: a property keyed by `N`'s own text, whose value is the Zod of `S`                                                                                                                    | Carried: a property keyed by `N`'s own text, of the type of `S`                                                                                                                                                                             | By companion (Zod)                            |
| `properties`, an entry `N: S`, where `N` is `__proto__`                                                          | Unexpressible: Zod does not check this key                                                                                                                                                    | Carried: a property, as for any other key                                                                                                                                                                                                   | Unexpressible, as the Zod that enforces it is |
| `properties`, an entry `N: S`, where `N` is an inherited name that `required` leaves out                         | Unexpressible: Zod takes an absent key of this name to be present                                                                                                                             | For `constructor`, `hasOwnProperty`, `isPrototypeOf`, `propertyIsEnumerable`, `toLocaleString`, `toString` and `valueOf`, unexpressible: TypeScript finds the key in every object. For any other, carried: a property, as for any other key | Unexpressible, as the Zod that enforces it is |
| `required`, where it names `N`                                                                                   | Carried: the property is the Zod of `S` and nothing more                                                                                                                                      | Carried: `N: T`, where `T` is the type of `S`                                                                                                                                                                                               | By companion (Zod)                            |
| `required`, where it leaves `N` out, or is absent                                                                | Carried: `.exactOptional()` on the property, so the key may be absent and may not be `undefined`                                                                                              | Carried: `N?: T`. A consumer who compiles without `exactOptionalPropertyTypes` may also write `undefined`, which is no JSON value                                                                                                           | By companion (Zod)                            |
| `additionalProperties: false`, where `properties` has a key                                                      | Carried: the object is `z.strictObject`, which refuses a key it does not name                                                                                                                 | By companion (Zod): the type lists the known keys. The compiler refuses another key only in an object written in place                                                                                                                      | By companion (Zod)                            |
| `additionalProperties: false`, where `properties` is absent or empty                                             | Carried: `z.strictObject({})`                                                                                                                                                                 | Carried: an index signature over `string` of type `never`                                                                                                                                                                                   | By companion (Zod)                            |

**`type: object` beside a choice.** This row is for a schema that holds `type: object`, one
of `anyOf` and `oneOf`, and no other keyword but annotations. Every branch accepts objects
only, and states its policy for unknown keys or has been closed (SPEC-P-1).

| Row                                       | Zod                                                                             | TypeScript                  | Endpoint definitions        |
| ----------------------------------------- | ------------------------------------------------------------------------------- | --------------------------- | --------------------------- |
| `type: object`, beside `anyOf` or `oneOf` | Carried: nothing is written, because every branch refuses what is not an object | Carried: nothing is written | Carried: nothing is written |

**Choices.** These rows are for a schema that holds one of the two keywords, and beside it
nothing but annotations, or `type: object` as in the row above.

| Row          | Zod                                                                                                                 | TypeScript                                                                                | Endpoint definitions |
| ------------ | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | -------------------- |
| `anyOf: […]` | Carried: `z.union([…])` of the Zod of each branch, in the source's order                                            | Carried: the union of the branches' types                                                 | By companion (Zod)   |
| `oneOf: […]` | Carried: `z.xor([…])` of the Zod of each branch, in the source's order. It refuses a value that two branches accept | Carried as the union of the branches' types; that exactly one accepts, by companion (Zod) | By companion (Zod)   |

**Arrays.** These rows are for a schema whose `type` is `array` and no other type, and which
holds `items: S`, where `S` is a schema and not `true` or `false`. `n` is the value of
`minItems`.

| Row                                                  | Zod                                                           | TypeScript                                     | Endpoint definitions |
| ---------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------- | -------------------- |
| `type: array`                                        | Carried: `z.array(…)`                                         | Carried: an array type, `T[]`                  | By companion (Zod)   |
| `items: S`                                           | Carried: the Zod of `S`, as the argument of `z.array`         | Carried: the type of `S`, as the `T` of `T[]`  | By companion (Zod)   |
| `minItems: n`, where `n` is at most 9007199254740991 | Carried: `.min(n)` on `z.array(…)`, with `n` of 0 written too | By companion (Zod): the type is the same `T[]` | By companion (Zod)   |

**Bounds.** These rows are for a schema whose `type` is `number` and no other type. `M` is the
value of `maximum`.

| Row                                                                                                                     | Zod                                                | TypeScript                                        | Endpoint definitions                          |
| ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------- | --------------------------------------------- |
| `maximum: M`, where a JavaScript number holds `M`: it is exactly `M`, or `M` is the shortest decimal that stands for it | Carried: `.lte(M)` on `z.number()`                 | Carried as `number`; the bound by companion (Zod) | By companion (Zod)                            |
| `maximum: M`, where `M` has more digits than a JavaScript number holds                                                  | Unexpressible: the nearest number is another bound | Unexpressible, as the Zod that enforces it is     | Unexpressible, as the Zod that enforces it is |

These rows say nothing of, and section 12 holds for each:

- an object with any other keyword that limits its keys, such as `patternProperties`,
  `minProperties` or `dependentRequired`, and one whose `additionalProperties` is `true` or
  `{}`, or is a schema beside `properties`;
- a name in `required` that `properties` does not hold;
- a choice beside any other keyword that limits a value, both choices in one schema, and
  `type: object` beside a choice with a branch that is not as the row says;
- an array with no `items`, with `items: true` or `items: false`, or with `prefixItems`,
  `contains`, `maxItems` or `uniqueItems`, and a `minItems` above 9007199254740991;
- `object` or `array` in a list of types;
- `maximum` where the type is `integer` or a list of types, or where its value is greater than
  any JavaScript number, and the bounds `minimum`, `exclusiveMinimum` and
  `exclusiveMaximum`.

## What it replaces

Nothing. Appendix B of 0.11.1 has no row for these ten constructs in any column.

## Evidence

The prototype, at commit `9683f1cb` of the branch `design/model-prototype`, was run on
19 December 2026 over Oak's v1 document (1.1.1). Test files are under
`lib/tests-picture/design/slice/`.

Three tests bear on every row that Oak uses, over 206 outermost schemas:

- **Zod:** `oak-samples.e2e.test.ts`, "decides every sample as Ajv does by the raw document":
  77,729 samples (29,120 accepted, 48,609 refused), 0 disagreements.
- **TypeScript:** `oak-types.e2e.test.ts`, "has the same type at every address, the same keys
  and no `any`", with `exactOptionalPropertyTypes` and without.
- **Endpoint definitions:** `proof/boundaries.e2e.test.ts`, "are the same in every output, for
  each of its 32 operations": the address of every schema is the same in the endpoint
  definitions as in the Zod. The written module was also searched: it holds none of the ten
  keywords as a key.

"Oak" below counts the construct in the source, and then what the Zod written for Oak holds.

| Row                                      | Oak                                                                                                             | The test of the form by itself                                                                                                                                                                       |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type: object`                           | 246 not beside a choice; 246 `z.strictObject`, two of them the maps of B.2. One states no policy, and is closed | `object.e2e.test.ts`, "decides every sample of every form as Ajv does"                                                                                                                               |
| `properties`, the first case             | 244 objects                                                                                                     | The same test; and `write/types/schema.unit.test.ts`, "is the type written by hand, and no other"                                                                                                    |
| `properties`, the second and third cases | None                                                                                                            | `write/zod/module.integration.test.ts`, "a key Zod would misread, and only such a key", for the Zod. For the TypeScript: no evidence, see below                                                      |
| `required`, both cases                   | 240 objects hold `required`; 226 `.exactOptional()`                                                             | `object.e2e.test.ts`, "refuses an optional key given `undefined`, as a key stated wrongly"; `write/types/schema.unit.test.ts`, "takes `undefined` for an optional key only where the option lets it" |
| `additionalProperties: false`, with keys | 243                                                                                                             | `object.e2e.test.ts`, "is caught by the samples where each object that states no policy is left open"                                                                                                |
| `additionalProperties: false`, no keys   | None                                                                                                            | `object.e2e.test.ts`, the forms "no keys" and "an empty list of keys", in its tests of samples and of types                                                                                          |
| `type: object` beside a choice           | 16, all beside `oneOf`                                                                                          | `close.e2e.test.ts`, "stands as it is", for `oneOf` and for `anyOf`                                                                                                                                  |
| `anyOf`                                  | 9                                                                                                               | `choice.e2e.test.ts`, "decides every sample as Ajv does", and "is caught by the samples where any is exactly one"                                                                                    |
| `oneOf`                                  | 16; 16 `z.xor`                                                                                                  | `choice.e2e.test.ts`, the same test, and "is caught by the samples where exactly one is any"                                                                                                         |
| `type: array`, `items`                   | 138; 138 `z.array`                                                                                              | `array.e2e.test.ts`, "decides every sample as Ajv does" and "has the same types in Zod as in TypeScript"                                                                                             |
| `minItems`                               | 1, of value 1: `.min(1)`                                                                                        | `array.e2e.test.ts`, "is caught by the samples where the bound is dropped", and the form "minItems of 0"                                                                                             |
| `maximum`, the first case                | 9, each of value 300: `.lte(300)`                                                                               | `scalar.e2e.test.ts`, "is caught by the samples where `maximum` is one more" and "where `maximum` is exclusive"                                                                                      |

Oak alone cannot show that `oneOf` is not `anyOf`: no value fits two branches of any of its 16
choices (`oak-samples.e2e.test.ts`, "leave no value that two branches of a `oneOf` accept").
The forms in `choice.e2e.test.ts` overlap on purpose, and do show it.

**No evidence** by any kept test for these. Oak uses none of them. Each was run once by hand on
19 December 2026, at the same commit, from a document of one schema:

- **`properties`, the second and third cases, in TypeScript.** The type writer wrote
  `__proto__` as a property, refused an optional `constructor`, and wrote an optional
  `__defineGetter__`. Missing: a test of each, and one that the compiler checks a property
  named `__proto__`.
- **`maximum`, the second case.** The Zod writer refused `0.12345678901234567890123` and
  `9007199254740993` as `UNEXPRESSIBLE`. The type writer wrote `number` for both, though rule 3
  of Appendix B.1 makes it a rejection there too. `exact.unit.test.ts`, in the folder above,
  tests the arithmetic, and no test reaches the refusal. Missing: a test of the refusal in each
  output.
- **The endpoint definitions, in the same three rows.** The cells follow from rule 3. The
  endpoint writer does not look at a schema, so it would not refuse. Missing: a run that gives
  no endpoint definitions where the Zod is refused, and a test of it.

## What breaks if the owner says no

These ten constructs shape almost every schema Oak has. Without rows, Castr has no approved
output for any object, list or choice, and SPEC-C-1 cannot be advertised. If he refuses one
row only, that construct stays in no row, and work that depends on it stops (SPEC-I-1).

## What the owner should see

- **"By companion" promises more than is written.** Section 3 says that a construct carried by
  companion is "also visible as documentation" where it is not enforced. The TypeScript and the
  endpoint definitions written for Oak hold no comment: nothing there tells a reader that a
  list needs one item or that a limit is 300. The rows of B.2 and B.3 have the same fault.
  Either the writers add it, or the definition drops those words.
- **A `oneOf` in TypeScript is wider than its source.** The type lets through a value that two
  branches accept. Only the Zod refuses it.
