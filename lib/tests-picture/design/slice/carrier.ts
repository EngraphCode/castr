/**
 * What a parameter or a header carries. Of all that is said of either, that alone holds a
 * shape, so it is all that whoever goes through the shapes of a document takes from them. A
 * fact added to either does not compile until it is named here, and said to hold one or not.
 */

import { nothingElse } from '../nothing-else.js';
import type { Carried } from '../boundary.js';
import type { Defined } from '../root.js';

export function carriedByParameter({ is }: Defined<'parameter'>): Carried {
  const {
    carried,
    name: _name,
    location: _location,
    mayBeEmpty: _mayBeEmpty,
    description: _description,
    required: _required,
    deprecated: _deprecated,
    example: _example,
    examples: _examples,
    extensions: _extensions,
    ...left
  } = is;
  nothingElse(left);
  return carried;
}

export function carriedByHeader({ is }: Defined<'header'>): Carried {
  const {
    carried,
    description: _description,
    required: _required,
    deprecated: _deprecated,
    example: _example,
    examples: _examples,
    extensions: _extensions,
    ...left
  } = is;
  nothingElse(left);
  return carried;
}
