# Amendment 0.12.0: how an object is closed, and how agreement is proved

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

Three clauses change here: SPEC-P-1 (unknown keys), SPEC-G-4 (the proof that the outputs
agree with the source) and SPEC-P-8 (`z.url()`). Appendix A gains a row because of the
last.

Some words, once. An _unknown key_ is a key of an object that its schema does not name. A
schema that says what happens to unknown keys _states a policy_; `additionalProperties:
false` is one. To _close_ an object is to refuse its unknown keys. A schema _accounts for_
a key when it names the key or states a policy that covers it. A _choice_ is `anyOf` or
`oneOf`, and its schemas are its _branches_.

## 1. SPEC-P-1, unknown keys

### New text

- **SPEC-P-1 Unknown keys.** An object has exactly one of four unknown-key policies:
  **closed** (an unknown key is an error), **open** (carried unconstrained), **constrained**
  (an unknown key must satisfy a stated shape), **stripped** (accepted and removed from the
  produced value). All four are meanings.
  - _Reading._ The model records an object that states no policy as stating none. Castr
    then reads it as **closed**. This applies to every document Castr reads, whoever wrote
    it. A Zod `z.object()` with no catchall states **stripped** and is read as stripped.
    The closed reading is a Castr profile decision, not fidelity to the source: JSON
    Schema and OpenAPI read an object that states no policy as open, so this reading
    narrows the source's accepted set. SPEC-G-4 proves it (the owner's decision card of
    2 November 2026).
  - _By value._ The owner, 25 November 2026, chose "A: by value". The value is first
    decided as its source states it. An object is then refused if it holds a key that no
    schema applied at that place in the value, and accepting it, accounts for. So the
    closed reading only ever refuses more than the source does. It belongs to a place in
    a value and not to one schema: two schemas that describe one object are closed over
    the keys of both. A schema that says nothing of objects closes nothing. A schema used
    only as a test, as under `not` or `contains`, does not close the value it tests.
  - _Closing._ Closing is a step of its own, after reading and before writing. It gives
    each object that states no policy one of three answers:
    1. **As it stands.** The schemas beside the object already account for every key, so
       nothing is supplied. An example is `type: object` beside a `oneOf` whose branches
       are all closed.
    2. **By rewriting.** The object is closed where it is written: alone, or as a branch
       of a choice. A branch is closed only where Castr can show that this decides every
       value as closing the whole choice would. It can show that where no value fits two
       branches, because they accept different kinds of value or both require a key that
       can hold no one value in both. It can also show it from the keys the branches name.
    3. **Refused.** Castr has no rewriting that it can show to be right. The object
       receives a `NOT-YET-BUILT` rejection. That says what Castr does, and is no claim
       that the target cannot express it. Today it includes every object described inside
       a test.
  - _Writing._ No writer closes an object. A writer of Zod, TypeScript or JSON Schema
    refuses an object that still states no policy, unless that object was left as it
    stands. In Zod and JSON Schema every other object is written with its policy
    stated; a TypeScript type cannot refuse an unknown key. In Zod, closed is
    `z.strictObject`, open is `z.looseObject`, constrained is `.catchall(S)`, stripped is
    `z.object`. In JSON Schema, closed is `additionalProperties: false`, or
    `unevaluatedProperties: false` where the closure covers several schemas; a dialect
    that cannot close across composition receives a located rejection.
  - _Reporting._ Every object that Castr closed is listed in the run's report, with its
    place. One left as it stands is not listed, because Castr supplied nothing there.

### What it replaces

The whole clause. Its first paragraph is unchanged. _Reading_ gains its first sentence.
_By value_ and _Closing_ are new. _Writing_ and _Reporting_ were:

> - _Writing._ Every expression Castr writes states the policy explicitly. Closure is
>   written with the keyword that expresses it in the target dialect: across composition
>   and references that is `unevaluatedProperties`, and a dialect that cannot close across
>   composition receives a located rejection. In Zod, closed is `z.strictObject`, open is
>   `z.looseObject`, constrained is `.catchall(S)`, stripped is `z.object`.
> - _Reporting._ Every object whose policy Castr supplied by this rule is listed in the
>   run's report.

### Consequences the owner should see

Each follows from closing by value.

- `{"type": "object"}` with nothing else accepts only `{}`.
- An object that requires a key it neither names nor covers by a policy accepts nothing.
- A `oneOf` is not made clearer by closing. Two branches that both accept a value before
  closing still both accept it, so the choice refuses it, as the source does.
- For `anyOf` over an object with `a` and an object with `b`, the value `{a, b}` is
  accepted. Closing each branch alone would refuse it, so Castr refuses to convert that
  schema today. A correct form in Zod is known for it and is not built.

### Evidence

Test names are under `lib/tests-picture/design/` on the branch `design/model-prototype`,
run on 19 December 2026.

| Statement                                          | Test, and what it showed                                                                                                                                                                                                                                                                               |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| By value, over the keys of every schema at a place | `profile.unit.test.ts`, "close over the keys of both", "accepts only the empty object when it names the kind and no field", "does not make a choice of exactly one accept what its source refuses". These run the model's own evaluator                                                                |
| The three answers                                  | `slice/close.e2e.test.ts`, "stands as it is" (2 schemas) and "is rewritten" (9 schemas): no sample is decided differently from Ajv, which closes the raw schema itself. "is refused where closing each branch decides otherwise": for `anyOf` and for `oneOf`, the simple rewriting disagrees with Ajv |
| Oak's document                                     | "is 17 objects, 16 of them beside `oneOf`" and "stands as it is or is closed, and no more, over the whole of Oak": 16 stand, 1 is closed, 0 are refused. The one is the request body of `getLessonsPostCheckRestrictedLessons`                                                                         |
| An object left open by mistake is seen             | `slice/oak-samples.e2e.test.ts`, "the request body left open is seen, and nothing else is", in Zod and in JSON Schema                                                                                                                                                                                  |
| A writer does not close                            | `slice/object.e2e.test.ts`, "leaves the document it was given as it was, for a writer to refuse"; the Zod, type and JSON Schema writers each have a case that refuses an unstated policy                                                                                                               |

Not shown: open objects, stripped objects and `unevaluatedProperties: false` written over
several schemas. Oak's document has none of them, and the prototype refuses the first two.

### What breaks if the owner says no

The text of 0.11.1 does not say where a closure goes when several schemas describe one
object. The obvious reading closes each branch, and for a `oneOf` that can accept a value
the source refuses, which SPEC-PR-2 forbids. Oak's 16 choices would have no approved
reading.

## 2. SPEC-G-4, expressions agree with each other and with their source

### New text

- **SPEC-G-4 Expressions agree with each other and with their source.** The shapes to
  compare, and their addresses, are counted in the raw source document and never in what
  Castr read. For every one of them, seven checks run. None is enough alone.
  1. _Decisions._ For every sampled value, these decisions are identical: an independent
     reference validator run against the source document in the source's own dialect; the
     generated Zod validator; and the same reference validator run against any JSON Schema
     Castr generated. The reference validator does not coerce types, insert defaults or
     remove properties, and `format` asserts per SPEC-P-3. A shape with no accepted sample, or no
     refused one, fails the check, unless the check shows from the source that there is no
     such value.
  2. _Values._ For every sampled value the generated Zod validator accepts, the value it
     returns equals the input with each default the source inserts added and, for a
     stripped object, each unknown key removed. A Zod `.default` inserts; a JSON Schema or
     OpenAPI `default` is an annotation (SPEC-P-6) and inserts nothing.
  3. _Assignable._ The generated TypeScript type for a side, and `z.input` or `z.output`
     of the generated Zod validator for that side, are each assignable to the other.
  4. _The same type._ The compiler finds those two types to be one and the same.
  5. _Keys._ A walk of the two types finds the same keys at every depth, each optional in
     both or in neither.
  6. _No `any`._ That walk finds `any` nowhere in either type.
  7. _Statuses._ The keys of each operation's `responses` in the TypeScript type are the
     ones the source states, an exact code as a number and not as text (SPEC-C-1).

  Checks 3 to 7 are made by the compiler under `strict`, with
  `exactOptionalPropertyTypes` on and again with it off.

  _Closing the source._ The reference validator is given the source with each object that
  states no policy closed per SPEC-P-1. The check does this itself, with no part of
  Castr: it adds `unevaluatedProperties: false` once for each place in a value, on the
  outermost schema that describes that place, and leaves the branches of a choice as they
  are. A schema it does not know how to close is an error, and the check fails.

  _What each check is for._ For checks 3 to 7, which compare types, the fault named is one
  that the checks on types before it miss.

  | Check         | A fault it catches                                                                                                        |
  | ------------- | ------------------------------------------------------------------------------------------------------------------------- |
  | Decisions     | A `maximum` that is one too great; an object left open                                                                    |
  | Values        | A validator that accepts a value rightly and gives back another                                                           |
  | Assignable    | `null` written as `undefined`; an optional key made required                                                              |
  | The same type | An optional key left out of the TypeScript type; a property typed `any` there. Each type is still assignable to the other |
  | Keys          | None beyond the check before it. It is a second reading, made without the compiler's verdict on sameness                  |
  | No `any`      | A property typed `any` in the Zod and in the type, which are then the same type                                           |
  | Statuses      | Status keys written as text. The types at each address are still the same, and a client finds no data                     |

  Decisions cannot tell apart two named definitions that decide alike, so one written
  under the other's name is not seen here. SPEC-G-8 compares names. A disagreement is
  reported naming the shape, the sampled value or the two types, and what differed
  (SPEC-PR-8).

### What it replaces

The whole clause. It compared decisions and returned values as checks 1 and 2 do. On
types it said only:

> The generated TypeScript type for a side and `z.input` or `z.output` of the generated
> Zod validator for that side are mutually assignable, checked by the compiler under
> `strict` in both directions.

On closing it said: "each object whose unknown-key policy the source leaves unstated read
as closed per SPEC-P-1, the closing made by a transformation independent of Castr's
parser".

### Evidence

All on Oak's v1 document: 206 outermost schemas, 32 operations.

| Check               | Test under `slice/`, and figure                                                                                                                                                                                                                                   |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Decisions, values   | `oak-samples.e2e.test.ts`, "decides every sample as Ajv does by the raw document": 63,103 samples (17,280 accepted, 45,823 refused), 0 disagreements in Zod and 0 in JSON Schema. A `maximum` moved by one either way is seen at its address and no other         |
| Checks 3 to 7       | `oak-types.e2e.test.ts`, "has the same type at every address, the same keys and no `any`": 206 addresses, no finding, in both compiler modes                                                                                                                      |
| The faults on types | The same file, "is seen": seven deliberate breaks, each found by the checks named for it and by no other. Two matter most: `any` in both modules is found by the search for `any` alone, and statuses as text by the statuses check alone, of the checks on types |
| A client            | The same file, "gives a client no data where its statuses are text": `openapi-fetch` finds no `data`                                                                                                                                                              |
| The check's closing | `proof/samples.unit.test.ts`, "closes once, at the outermost schema, and does not close the branches of a choice"                                                                                                                                                 |
| The limit on names  | `oak-samples.e2e.test.ts`, "but not where a component has the schema of another that decides alike"                                                                                                                                                               |

Two things have no kept test. The tests report checks 3 and 4 together, so that
assignability alone misses a dropped optional key and `any` was shown by a separate run of
the compiler (TypeScript 6.0.3, 19 December 2026, both modes). And no deliberate break was
run for check 2 alone.

### What breaks if the owner says no

The proof stays at assignability. A client could then lose an optional field, or find
`any` where a type belongs, or lose every response because its statuses are text, while
the proof passes.

## 3. SPEC-P-8, `format: uri` in Zod

### New text

- **SPEC-P-8 `format: uri` in Zod.** Castr writes `format: uri` as `z.url()`. Zod's
  `z.url()` follows the WHATWG URL Standard, and `format: uri` is RFC 3986. The two
  decide some strings differently, in both directions: `z.url()` accepts strings RFC
  3986 refuses (one with a space or an invalid percent-escape, for example), and it
  refuses strings RFC 3986 accepts (a scheme with an empty authority, such as
  `http://`, for example). For such a string the generated Zod validator and the source
  disagree. The written validator also trims: it returns the string without the white
  space at its ends, and without any tab or line break inside it. RFC 3986 refuses every
  string that this changes, so a string the source accepts is never changed. These are
  declared limits of the Zod that Castr writes, not fidelity to the source. The samples
  of SPEC-G-4 hold no string on which the two differ, and every run's report states both
  limits once. Because `z.url()` can change a value, it is outside the declarative subset
  (SPEC-P-2), and a Zod source that holds it receives a located rejection.

In Appendix A, the row for string formats becomes two:

| Construct                                                                             | Author's code | In the value domain | Sides agree                        | Profile                                                             |
| ------------------------------------------------------------------------------------- | ------------- | ------------------- | ---------------------------------- | ------------------------------------------------------------------- |
| `z.email`, `z.uuid`, `z.iso.*` and the other string formats, except those named below | no            | yes                 | yes                                | accepted (SPEC-P-3)                                                 |
| `z.url`, `z.httpUrl`                                                                  | no            | yes                 | no: the string returned is trimmed | rejected when read; `z.url` is written for `format: uri` (SPEC-P-8) |

### What it replaces

The clause, which had no sentence on trimming or on reading, and said "This is a declared
limit" and "states the limit once". In Appendix A, the row "`z.email`, `z.uuid`,
`z.iso.*` and the other string formats", which said the sides agree for all of them.

### Evidence

- The two directions: `slice/oak-samples.e2e.test.ts`, "the known limit of `uri`, at each
  of the 5 places Oak's document has one". Six strings are decided as the clause says at
  all five places, and the written JSON Schema decides them as Ajv does.
- The trimming: run against Zod 4.6.7 on 19 December 2026. `z.url()` and `z.httpUrl()`
  each accept `" https://example.org/a "`, and one with a line break inside the host, and
  return `"https://example.org/a"`. `z.email()`, `z.uuid()` and `z.iso.datetime()` refuse
  a string with a space at each end. No kept test holds the trimming yet.

### What breaks if the owner says no

The specification stays false in two places: SPEC-P-2 says a produced value differs only
by a default or a stripped key, and Appendix A says the sides of every string format agree.

### What the owner should see

Castr could not read back the Zod it writes for Oak's document, which holds `z.url()` in
five places. Reading Zod is not in this version. The version that brings it has to settle
this: either Castr still refuses its own output there, or this answer changes.

## The owner's words

Both are options he chose by question prompt on 25 November 2026, recorded in
`.agent/memory/operational/threads/castr-correction.next-session.md` under "three answers
from the owner":

- on the closed reading under a choice: "A: by value (Recommended)";
- on `z.url()`: "Declare it (Recommended)", which the record gives as: keep writing it,
  declare that it trims, keep refusing to read it, and correct Appendix A.
