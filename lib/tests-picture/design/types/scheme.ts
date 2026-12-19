/**
 * The ways to be let in.
 */

import type { Extensions } from './extensions.js';

interface Flow {
  readonly scopes: ReadonlyMap<string, string>;
  readonly refresh?: string;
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
    | { readonly scheme: 'http'; readonly name: string; readonly bearerFormat?: string }
    | { readonly scheme: 'mutual-tls' }
    | { readonly scheme: 'open-id'; readonly discovery: string }
    | {
        readonly scheme: 'oauth2';
        readonly metadata?: string;
        readonly implicit?: Flow & { readonly authorise: string };
        readonly password?: Flow & { readonly token: string };
        readonly clientCredentials?: Flow & { readonly token: string };
        readonly authorisationCode?: Flow & { readonly authorise: string; readonly token: string };
        readonly deviceAuthorisation?: Flow & { readonly device: string; readonly token: string };
      };
  readonly extensions: Extensions;
}
