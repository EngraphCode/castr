/**
 * What the coverage map is made of: the entry a kind has, and the parts the map is in.
 *
 * A kind is settled, or it is in the one group that owes it. Each group is a file of its
 * own, so that the work that builds one changes no file another needs.
 */

/** What the prototype does with one kind. Every name under `held` is one `elements()` gives. */
export type Coverage =
  /** Held by these elements. */
  | { readonly held: readonly string[] }
  /** Held by these elements, but not all of it: what is missing is not yet held. */
  | { readonly held: readonly string[]; readonly owed: string }
  /** Held by these elements, but not all of it: the rest is outside, by this clause. */
  | { readonly held: readonly string[]; readonly refused: string }
  /** Decides how a document is read. The model holds what was read, not this. */
  | { readonly reading: string }
  /** Outside the model, by this clause of the specification. */
  | { readonly refused: string }
  /** Not yet held, and not refused. */
  | { readonly owed: string };

/** A list of kinds, each computed from a format's published definitions or read from its text. */
export type ListName =
  | 'Draft 2020-12 keyword'
  | 'Draft-07 keyword'
  | 'JSON Schema type'
  | 'Draft 2020-12 name outside its vocabularies'
  | 'JSON Schema text'
  | 'OpenAPI'
  | 'OpenAPI schema vocabulary'
  | 'OpenAPI text'
  | 'Zod schema'
  | 'Zod check';

/** Entries for kinds of some of the lists. */
export type KindsByList = Readonly<Partial<Record<ListName, Readonly<Record<string, Coverage>>>>>;

/** Kinds the model owes that are built together, by one unit of the plan. */
export interface Group {
  readonly unit: string;
  readonly kinds: KindsByList;
}

/** One entry of the map, and the part of the map it is in. */
export interface Placed {
  readonly kind: string;
  readonly part: string;
}

/** The kinds a group still owes, in its order, each after the name of its list. */
export function owedIn({ kinds }: Group): readonly string[] {
  return Object.entries(kinds).flatMap(([list, entries]) =>
    Object.entries(entries)
      .filter(([, entry]) => 'owed' in entry)
      .map(([kind]) => `${list} ${kind}`),
  );
}

/**
 * What is wrong with where a list's kinds are placed: a kind in no part of the map, a kind
 * in two, and an entry for a kind that is gone.
 */
export function misplaced(kinds: readonly string[], entries: readonly Placed[]): readonly string[] {
  const gone = entries.filter(({ kind }) => !kinds.includes(kind));
  return [
    ...kinds.flatMap((kind) => {
      const parts = entries.filter((entry) => entry.kind === kind).map(({ part }) => part);
      return parts.length === 1 ? [] : [`${kind}: in ${parts.join(' and ') || 'no part'}`];
    }),
    ...gone.map(({ kind, part }) => `${kind}: in ${part}, and it is no kind`),
  ];
}
