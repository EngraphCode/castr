/**
 * An example of a value.
 */

import type { Constant } from './constant.js';
import type { Extensions } from './extensions.js';
import type { Words } from './words.js';

/** An example of a value. */
export interface Example extends Words {
  readonly value:
    | { readonly given: 'data'; readonly data: Constant }
    | { readonly given: 'serialised'; readonly text: string }
    | { readonly given: 'elsewhere'; readonly url: string }
    /** Given without saying which of data and serialised it is. */
    | { readonly given: 'unsaid'; readonly value: Constant };
  readonly extensions: Extensions;
}
