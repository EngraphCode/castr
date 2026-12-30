/**
 * The ways to be let in.
 */

import type { Extensions } from './extensions.js';

interface Flow {
  readonly scopes: ReadonlyMap<string, string>;
  readonly refresh?: string;
  readonly extensions: Extensions;
}

export interface Scheme {
  readonly description?: string;
  readonly deprecated: boolean;
  readonly by:
    | {
        readonly scheme: 'key';
        readonly name: string;
        readonly location: 'query' | 'header' | 'cookie';
      }
    /** The name of the scheme is in small letters, for HTTP gives its letters no case. */
    | { readonly scheme: 'http'; readonly name: string; readonly bearerFormat?: string }
    | { readonly scheme: 'mutual-tls' }
    | { readonly scheme: 'open-id'; readonly discovery: string }
    | {
        readonly scheme: 'oauth2';
        readonly metadata?: string;
        /** Those given among the flows, and not on one of them. */
        readonly flowsExtensions: Extensions;
        readonly implicit?: Flow & { readonly authorise: string };
        readonly password?: Flow & { readonly token: string };
        readonly clientCredentials?: Flow & { readonly token: string };
        readonly authorisationCode?: Flow & { readonly authorise: string; readonly token: string };
        readonly deviceAuthorisation?: Flow & { readonly device: string; readonly token: string };
      };
  readonly extensions: Extensions;
}
