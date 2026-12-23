# Amendment 0.12.0: what returns

**Status: a draft for specification 0.12.0, not reviewed and not approved.** It changes nothing in
`docs/SPECIFICATION.md`. [The README](README.md) says what comes first.

One new clause. It says what has been shown to come back from what Castr writes, and from
where, so that nobody reads more into the proof than it holds.

## SPEC-G-8, what returns (new, at the end of section 8)

### New text

- **SPEC-G-8 What returns.** A thing _returns_ when what Castr wrote holds enough to give
  it back with its meaning unchanged. Three parts of meaning are compared: the values
  accepted; the descriptions and every other annotation, the names and the references; and
  the boundaries. Each is judged outside Castr: the values by the reference validator of
  SPEC-G-4, the rest by a comparison with the raw source document that uses neither
  Castr's readers nor its writers. On the corpus document of SPEC-C-1:
  1. _From the model, the whole document returns as OpenAPI._ All three parts are
     compared, with nothing closed. This shows what the model holds. It advertises no
     capability to write OpenAPI, and it becomes a required check when Castr's OpenAPI
     writer lands.
  2. _From the Zod, every schema returns._ Zod's own JSON Schema converter reads the
     module Castr wrote. The first two parts are compared. A Zod module holds schemas
     only, so nothing else of a document returns from it. This shows what the Zod holds.
     It does not show that Castr reads Zod.
  3. _From TypeScript, nothing is claimed to return._ TypeScript is not read (section 6).

  The differences allowed are these and no others. The check reports how often it met
  each, and any other fails it.

  | Difference                                                                       | Where     | Why the meaning is the same, or what declares it                                |
  | -------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------- |
  | `example: x` returns as `examples: [x]`                                          | Both      | The model holds one list of examples                                            |
  | `enum` of one value returns as `const`                                           | Both      | Both accept that value and no other                                             |
  | An empty `parameters` is left out                                                | The model | An operation with an empty list has no parameters, as one with no list has      |
  | `type: object` beside a choice is left out, where every branch is `type: object` | The Zod   | It refuses nothing the branches accept                                          |
  | `propertyNames: {type: string}` is left out                                      | The Zod   | Every property name is a string (Appendix B.2)                                  |
  | An object that stated no policy on unknown keys returns closed                   | The Zod   | This one narrows what is accepted: it is the profile's, and reported (SPEC-P-1) |

  What Zod's converter adds of its own, such as a `$schema`, is listed in the check and is
  no difference of Castr's. A repeatable cycle, in which Castr reads its own output and
  writes it again unchanged, is a later feature, and this clause promises none.

### What it replaces

Nothing. No clause of 0.11.1 says what returns. SPEC-G-4 covers values and types alone, so
a lost description or a wrong name passes it.

### Evidence

Test names are under `lib/tests-picture/design/slice/` on the branch
`design/model-prototype`, run on 19 December 2026 on Oak's v1 document.

| Statement                           | Test, and figure                                                                                                                                                                                                                                                                   |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The document returns from the model | `oak-returns.e2e.test.ts`, "with no difference that is not in the list". `example` to `examples` 122 times, `enum` to `const` 4 times, an empty `parameters` once. It returns as OpenAPI 3.1. Values were not sampled again: past those three, the two documents are equal as JSON |
| References return as references     | The same file, "with the 93 references to its named schemas that its boundaries make"                                                                                                                                                                                              |
| Every schema returns from the Zod   | `oak-from-zod.e2e.test.ts`, "all 206 of them, with no difference that is not in the list" and "and decide every sample as the document does": 206 schemas, 63,103 samples. Beside the 122 and the 4: `type: object` left out 16 times, `propertyNames` 2 times, 1 object closed    |
| A loss is seen                      | Six deliberate losses from the model: a description, a tag, the server, a reference, a description inside a schema, one value of a list. Five from the Zod: closed objects, `oneOf` written as `anyOf`, a component's name, a reference, a description. Each was found             |
| The boundaries in the three outputs | `proof/boundaries.e2e.test.ts`: 32 of 32 operations match the raw document in the types, the Zod addresses and the endpoint definitions. SPEC-C-1 already asks for this, and this clause does not repeat it                                                                        |

Not shown: that the Zod tells an optional key from one that may be `undefined`, since
Zod's converter gives both alike. SPEC-G-4's checks on types see that. Nor is anything
shown for a construct Oak's document does not use, past the few small schemas in
`oak-from-zod.e2e.test.ts`.

### What breaks if the owner says no

A lost description, a component under another's name, or a reference written out as a copy
could pass every other check. The checks exist in the prototype, and without the clause
nothing requires them of the product. Until the OpenAPI writer lands, the first is proved by
the prototype alone.

## The owner's words

In a working session, 19 December 2026:

- "\"Issues fixed\" should be dropped, it is too vague as a requirement". So the clause
  allows a list of named differences and nothing else.
- On the repeatable cycle: "that is work to explore later, do not derail current focus".
- "Castr is about schemas for data transmission and reception, not just any description of
  shape". So TypeScript is no source, and nothing returns from it.
