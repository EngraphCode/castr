/** Goes through all that a value holds, so that a check names only what it asks of. */

/** Every object in a value, at any depth, the value itself first. */
export function objectsIn(value: unknown): readonly object[] {
  const found: object[] = [];
  const left: unknown[] = [value];
  while (left.length > 0) {
    const one = left.pop();
    if (typeof one !== 'object' || one === null) {
      continue;
    }
    found.push(one);
    const members =
      one instanceof Map || one instanceof Set ? [...one.values()] : Object.values(one);
    left.push(...members.reverse());
  }
  return found;
}
