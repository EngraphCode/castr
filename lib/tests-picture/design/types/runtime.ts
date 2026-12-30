/**
 * Values read while an API runs.
 */

import type { Constant } from './constant.js';

/** A value read from a request or a response while an API runs. */
export type Runtime =
  | { readonly from: 'url' | 'method' | 'status' }
  | {
      readonly from: 'request' | 'response';
      readonly part:
        | { readonly of: 'header'; readonly name: string }
        | { readonly of: 'query' | 'path'; readonly name: string }
        /**
         * The steps of a pointer, each as its text says it: whether `1` is a key or an index
         * hangs on the value it meets at run time.
         */
        | { readonly of: 'body'; readonly steps: readonly string[] };
    };

/** A value a link passes on: stated, read at run time, or text with such readings in it. */
export type Passed =
  | { readonly passed: 'constant'; readonly value: Constant }
  | { readonly passed: 'runtime'; readonly value: Runtime }
  | { readonly passed: 'text'; readonly parts: readonly (string | Runtime)[] };
