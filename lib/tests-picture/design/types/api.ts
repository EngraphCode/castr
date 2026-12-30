/**
 * What a description says of the API as a whole.
 */

import type { TemplatePart } from './address.js';
import type { Extensions } from './extensions.js';
import type { Link } from './link.js';
import type { Security } from './security.js';
import type { Server } from './server.js';
import type { Use, UsesByName } from './use.js';
import type { Words } from './words.js';

/** One path of an API. */
export interface ApiPath {
  readonly path: readonly TemplatePart[];
  readonly item: Use<'path-item'>;
}

/** What a description says of the API as a whole. */
export interface Api extends Words {
  readonly title: string;
  readonly version: string;
  readonly terms?: string;
  readonly contact?: {
    readonly name?: string;
    readonly url?: string;
    readonly email?: string;
    readonly extensions: Extensions;
  };
  readonly licence?: {
    readonly name: string;
    readonly held:
      | { readonly as: 'identifier'; readonly spdx: string }
      | { readonly as: 'url'; readonly url: string }
      | { readonly as: 'unsaid' };
    readonly extensions: Extensions;
  };
  readonly more?: Link;
  /** Always at least one: a description that names none has one, at `/`. */
  readonly servers: readonly Server[];
  readonly security: Security;
  /** In the order the description gives them, which a tool may show them in. */
  readonly tags: readonly Use<'tag'>[];
  /**
   * The paths the API has, each with what is said of it. A path with nothing said is here too.
   * Absent where a description states none; an empty list may be one that is held back.
   */
  readonly paths?: readonly ApiPath[];
  /** Requests the provider may send that answer no call, by name. */
  readonly webhooks: UsesByName<'path-item'>;
  readonly extensions: Extensions;
  /** Those given beside the title and the version, and not on the description as a whole. */
  readonly informationExtensions: Extensions;
  /** Those given among the parts a description names. */
  readonly componentsExtensions: Extensions;
  /** Those given among the paths. There are none where the description states no paths. */
  readonly pathsExtensions: Extensions;
}
