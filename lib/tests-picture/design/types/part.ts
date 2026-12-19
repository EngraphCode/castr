/**
 * A part of a description: the join of every kind of part there is.
 */

import type { Alias } from './alias.js';
import type { Body } from './body.js';
import type { Callback } from './callback.js';
import type { Example } from './example.js';
import type { Follow } from './follow.js';
import type { Header } from './header.js';
import type { DefinitionId } from './identity.js';
import type { Media } from './media.js';
import type { Operation } from './operation.js';
import type { Parameter } from './parameter.js';
import type { PathItem } from './path-item.js';
import type { Response } from './response.js';
import type { Scheme } from './scheme.js';
import type { Tag } from './tag.js';
import type { Use } from './use.js';

/** A part of a description that has an identity and can be used more than once. */
export type Part =
  | { readonly part: 'path-item'; readonly is: PathItem }
  | { readonly part: 'operation'; readonly is: Operation }
  | { readonly part: 'parameter'; readonly is: Parameter }
  | { readonly part: 'header'; readonly is: Header }
  | { readonly part: 'body'; readonly is: Body }
  | { readonly part: 'media'; readonly is: Media }
  | { readonly part: 'response'; readonly is: Response }
  | { readonly part: 'example'; readonly is: Example }
  | { readonly part: 'follow'; readonly is: Follow }
  | { readonly part: 'callback'; readonly is: Callback }
  | { readonly part: 'scheme'; readonly is: Scheme }
  | { readonly part: 'tag'; readonly is: Tag };

/**
 * The kinds of part whose words a use can replace, so that a use of one, filed under a name,
 * is more than another name for it.
 */
export type Reusable =
  'parameter' | 'header' | 'body' | 'response' | 'example' | 'follow' | 'scheme';

/** What stands where a part is defined, and is a use of one defined elsewhere. */
interface UsedPart {
  readonly part: 'used';
  readonly of: Reusable;
  readonly use: Use;
}

export interface PartDefinition {
  readonly id: DefinitionId;
  readonly aliases: readonly Alias[];
  readonly part: Part | UsedPart;
}
