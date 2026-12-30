/**
 * An HTTP method.
 */

/** An HTTP method: one the formats name, or another token exactly as it is sent. */
export type Method =
  | {
      readonly method:
        'get' | 'put' | 'post' | 'delete' | 'options' | 'head' | 'patch' | 'trace' | 'query';
    }
  | { readonly method: 'other'; readonly token: string };
