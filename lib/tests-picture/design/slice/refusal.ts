/**
 * The one form of every refusal, whichever stage of the compiler it comes from.
 *
 * `stage` says which type `at` and `why` have, and `kind` is one of a list that each stage
 * closes. Each stage declares its own refusals in this form: the reader in `read/source.ts`,
 * the closing in `close.ts`, the writers in `write/refusal.ts` and the edits in
 * `edit/refusal.ts`. `render/refusal.ts` joins them, and is what makes a sentence of one.
 */

/** What could not be done: by which stage, of what kind, where, and why. */
export interface RefusalOf<Stage extends string, Kind extends string, At, Why> {
  readonly stage: Stage;
  readonly kind: Kind;
  readonly at: At;
  readonly why: Why;
}

/** Why a construct is refused: what it is of, and what is so of it there. */
export interface Because<Of, What = string> {
  readonly of: Of;
  readonly because: What;
}
