/**
 * How a reader of a value accounts for everything its type can say.
 *
 * It takes the fields by name, each into a variable, and hands what is left of the value to
 * `nothingElse`. Every field the type has is then named there, so one added to the model is left over, and
 * the reader does not compile until it takes that field too. A field it has no use for is
 * taken under a name that starts with `_`, beside the reason.
 */

/** A value with no field, not even one that may be absent. */
export type Nothing = Readonly<Record<string, never>>;

/**
 * Says that no field is left. The compiler is who asks it. A value that has more than its
 * type says is a fault of the program, and is not passed over either.
 */
export function nothingElse(left: Nothing): void {
  const [field] = Object.keys(left);
  if (field !== undefined) {
    throw new Error(`a value holds a field that its type does not have: ${field}`);
  }
}
