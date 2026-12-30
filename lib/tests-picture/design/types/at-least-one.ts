/**
 * Things of which there is at least one.
 */

/** A list that is never empty. */
export type AtLeastOne<Member> = readonly [Member, ...Member[]];

/** An object all of whose properties are optional and that has at least one of them. */
export type HavingOne<Whole> = {
  [Name in keyof Whole]-?: Whole & Required<Pick<Whole, Name>>;
}[keyof Whole];
