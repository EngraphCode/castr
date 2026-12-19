/**
 * The other names of what a description defines.
 */

import type { ResourceId } from './identity.js';

/**
 * A name a source gave a thing beside the place it is defined at. Each kind of name is looked
 * for in a way of its own, so a text that is one kind of name is never found as another.
 */
export type Alias =
  /** The name a document files it under. Two documents may each file a thing under one name. */
  | { readonly kind: 'component'; readonly name: string; readonly in: ResourceId }
  /** A name within the resource it is defined in, which its identity says. */
  | { readonly kind: 'anchor'; readonly name: string }
  /** An identifier, which is the same from everywhere. */
  | { readonly kind: 'identifier'; readonly uri: string };
