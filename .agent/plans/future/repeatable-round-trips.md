# Plan (Future): Repeatable round trips

**Status:** Planned; high level only, with no sub-plans  
**Created:** 2026-12-19  
**Last Updated:** 2026-12-19

---

## Goal

A document goes through Castr and back, again and again, and after the first pass nothing
changes.

The owner, 19 December 2026: "just make sure that the roundtrips are part of the future
feature, it's likely to early for a sub plan, but we can write a next features high level
plan. The expected constraint is something like `initial ingest and transformation ->
output -> normalised input -> repeatable idempotent transformation cycle between normalised
input and output` but that is work to explore later, do not derail current focus".

## Who gains

Someone who keeps a schema in one format and needs it in another can edit either side and
convert back, without differences they did not make.

## What is to be explored

- **The constraint itself.** The owner's words say "something like". The first pass may
  normalise; from then on the cycle between normalised input and output repeats without
  change.
- What "normalised" means for each format, and which differences the first pass may make.
- Which pairs of formats the cycle covers. TypeScript is never an input.

## What present work keeps it possible

All of it is in [the plan for an AST-only Castr](../active/ast-only-castr.md):

- **P5g** shows that Oak's document returns from the model.
- **P5h** shows that the Zod written from Oak's schemas holds enough to return, with Zod's
  own converter as a stand-in reader.
- **Labelled checks:** each check Castr writes as a function carries a label stored as data,
  so a reader can tell what it was (wave A-6).
- **Names kept apart:** a source name is held as data, apart from the generated identifier,
  so it can be written back (S16, F32).
- **Lane Z** gives Castr its own Zod reader and OpenAPI writer.

## When it starts

After lane Z. It does not hold any step of the present plan.
