/**
 * What the prototype does with each kind of construct a format has: the coverage map.
 *
 * Each kind has one entry. An entry names the elements of the prototype that hold the
 * kind, or says the kind decides how a document is read and is held nowhere, or cites the
 * clause of the specification that puts it outside the model, or says plainly that it is
 * owed. `coverage.e2e.test.ts` recomputes the lists of kinds and fails on a kind with no
 * entry or with two, an entry for a kind that is gone, and an entry naming an element the
 * prototype does not have.
 *
 * The entries are in `coverage-map/settled/`, one file for each format, and in
 * `coverage-map/groups/`, one file for each group of kinds the model owes. A group is what one
 * unit of the plan builds, whatever formats it touches. This file only joins them.
 *
 * The lists are the keywords and the type values of JSON Schema Draft 2020-12 and
 * Draft-07, the four names the 2020-12 dialect constrains outside its vocabularies, Zod's
 * schema definitions and checks, the objects and fields of an OpenAPI document, the
 * vocabulary OpenAPI adds to a schema, and the rows of the JSON Schema and the OpenAPI hand
 * lists that say what a model must hold, or what an absence means. The other rows of those
 * lists say how a document is read, written or judged, or that the text leaves a thing
 * undefined, and have no entry. Zod's formats are
 * placed in `coverage-map/groups/zod-formats.ts`, each as the value of the model it is.
 */

import { COMBINED_ANNOTATIONS } from './coverage-map/groups/combined-annotations.js';
import { CONTENT } from './coverage-map/groups/content.js';
import { DISCRIMINATOR } from './coverage-map/groups/discriminator.js';
import { DOCUMENTS_AND_DATA } from './coverage-map/groups/documents-and-data.js';
import { EXTENSIONS_AND_EXAMPLES } from './coverage-map/groups/extensions-and-examples.js';
import { FORMATS } from './coverage-map/groups/formats.js';
import { FORMS_OF_DATA } from './coverage-map/groups/forms-of-data.js';
import { NOTES_AND_LINKS } from './coverage-map/groups/notes-and-links.js';
import { PLACES_AND_ABSENCES } from './coverage-map/groups/places-and-absences.js';
import { UNDEFINED_KEYWORDS } from './coverage-map/groups/undefined-keywords.js';
import { XML } from './coverage-map/groups/xml.js';
import { ZOD_ONLY } from './coverage-map/groups/zod-only.js';
import type { Coverage, Group, KindsByList, ListName, Placed } from './coverage-map/kinds.js';
import { SETTLED_JSON_SCHEMA } from './coverage-map/settled/json-schema.js';
import { SETTLED_OPENAPI } from './coverage-map/settled/openapi.js';
import { SETTLED_ZOD } from './coverage-map/settled/zod.js';

export type { Coverage } from './coverage-map/kinds.js';

/** Every group of kinds the model owes. */
export const GROUPS: readonly Group[] = [
  EXTENSIONS_AND_EXAMPLES,
  NOTES_AND_LINKS,
  FORMATS,
  CONTENT,
  DISCRIMINATOR,
  XML,
  ZOD_ONLY,
  COMBINED_ANNOTATIONS,
  UNDEFINED_KEYWORDS,
  DOCUMENTS_AND_DATA,
  FORMS_OF_DATA,
  PLACES_AND_ABSENCES,
];

/** What is settled, by its format. A settled kind is owed nothing. */
export const SETTLED: readonly (readonly [string, KindsByList])[] = [
  ['settled JSON Schema', SETTLED_JSON_SCHEMA],
  ['settled OpenAPI', SETTLED_OPENAPI],
  ['settled Zod', SETTLED_ZOD],
];

const PARTS: readonly (readonly [string, KindsByList])[] = [
  ...SETTLED,
  ...GROUPS.map(({ unit, kinds }) => [unit, kinds] as const),
];

/** Every entry for a kind of one list, and the part of the map it is in. */
export function entriesOf(list: ListName): readonly (Placed & { readonly entry: Coverage })[] {
  return PARTS.flatMap(([part, kinds]) =>
    Object.entries(kinds[list] ?? {}).map(([kind, entry]) => ({ kind, part, entry })),
  );
}

function mapOf(list: ListName): Readonly<Record<string, Coverage>> {
  return Object.fromEntries(entriesOf(list).map(({ kind, entry }) => [kind, entry]));
}

export const DRAFT_2020_12 = mapOf('Draft 2020-12 keyword');
export const DRAFT_07 = mapOf('Draft-07 keyword');
export const TYPE_VALUES = mapOf('JSON Schema type');
export const DIALECT_2020_12_OWN_NAMES = mapOf('Draft 2020-12 name outside its vocabularies');
export const JSON_SCHEMA_TEXT = mapOf('JSON Schema text');
export const OPENAPI = mapOf('OpenAPI');
export const OPENAPI_TEXT = mapOf('OpenAPI text');
export const ZOD_SCHEMAS = mapOf('Zod schema');
export const ZOD_CHECKS = mapOf('Zod check');
