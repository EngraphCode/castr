/**
 * The one form of a regular expression, wherever a shape of strings or of keys states one.
 *
 * Its flags have no order (ECMA-262, RegExpInitialize asks only whether each is there), so they
 * are put in one: `iu` and `ui` are one value.
 */

import { nothingElse } from './nothing-else.js';
import { inOneOrder } from './order.js';
import type { StringFormat } from './types/format.js';
import type { Pattern } from './types/pattern.js';

export function patternInOneForm({ dialect, source, flags, ...left }: Pattern): Pattern {
  nothingElse(left);
  return { dialect, source, flags: inOneOrder(flags) };
}

/** A format, each expression that it is tested by in its one form. */
export function formatInOneForm(format: StringFormat): StringFormat {
  if ('pattern' in format) {
    return { ...format, pattern: patternInOneForm(format.pattern) };
  }
  if (format.name !== 'url') {
    return format;
  }
  const { hostname, protocol } = format;
  return {
    ...format,
    ...(hostname === undefined ? {} : { hostname: patternInOneForm(hostname) }),
    ...(protocol === undefined ? {} : { protocol: patternInOneForm(protocol) }),
  };
}
