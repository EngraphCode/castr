/**
 * What the definition of an endpoint is: all that a document says of one operation but for
 * its schemas, and the address of each of those (SPEC-E-1).
 */

import type { Carried } from '../../../boundary.js';
import type { TemplatePart } from '../../../model.js';
import type { Defined } from '../../../root.js';

import type { Server } from './servers.js';

type Styled = Extract<Carried, { readonly by: 'shape' }>['styled'];
type Location = Defined<'parameter'>['is']['location'];

/**
 * Where a schema stands in the modules that hold schemas: the registry, then the path's own
 * text, the method, and the names within the operation.
 */
export type SchemaAddress =
  | readonly ['parameters', path: string, method: string, location: Location, name: string]
  | readonly ['bodies', path: string, method: string, mediaType: string]
  | readonly ['responses', path: string, method: string, status: string, mediaType: string]
  | readonly ['headers', path: string, method: string, status: string, name: string];

/** Where an operation stands, which every address of a schema of it starts from. */
export type OperationPlace = readonly [path: string, method: string];

/** A header: what is said of it, and how its value is written as text. */
export interface EndpointHeader extends Styled {
  readonly name: string;
  readonly required: boolean;
  readonly description?: string;
  readonly deprecated: boolean;
  readonly schema: SchemaAddress;
}

export interface EndpointParameter extends EndpointHeader {
  readonly in: Location;
}

export interface EndpointContent {
  readonly mediaType: string;
  readonly schema: SchemaAddress;
}

export interface EndpointBody {
  readonly required: boolean;
  readonly description?: string;
  readonly content: readonly EndpointContent[];
}

export interface EndpointResponse {
  /** A code, or `4XX` and its like for a class, or `default` for all the rest. */
  readonly status: string;
  readonly description?: string;
  /** None where it has no content. */
  readonly content: readonly EndpointContent[];
  readonly headers: readonly EndpointHeader[];
}

/** What a caller gives to be let in, and where. */
export type SchemeKind =
  /** An HTTP scheme by its name, such as `bearer` or `basic`, in the `Authorization` header. */
  | { readonly by: 'http'; readonly name: string; readonly bearerFormat?: string }
  | {
      readonly by: 'key';
      readonly in: Extract<Defined<'scheme'>['is']['by'], { readonly scheme: 'key' }>['location'];
      readonly name: string;
    }
  | { readonly by: 'mutual-tls' }
  | { readonly by: 'open-id'; readonly discovery: string };

export interface EndpointScheme {
  /** The name the document gives it. */
  readonly scheme: string;
  readonly asks: readonly string[];
  readonly kind: SchemeKind;
  readonly description?: string;
  readonly deprecated: boolean;
}

export interface Endpoint {
  readonly method: string;
  /** The path as text. `parts` is the same, read. */
  readonly path: string;
  readonly parts: readonly TemplatePart[];
  /** A second address of the operation, where its source names it. */
  readonly name?: string;
  readonly summary?: string;
  readonly description?: string;
  /** The names of its tags, in its own order. */
  readonly tags: readonly string[];
  readonly deprecated: boolean;
  /** Its own, and those its path gives that it does not replace. */
  readonly parameters: readonly EndpointParameter[];
  readonly body?: EndpointBody;
  /** None where the document states none. */
  readonly responses: readonly EndpointResponse[];
  /**
   * Any one of these lets a caller in, and each needs every scheme in it. One that is empty
   * asks for nothing, and so does an empty list. It is the API's where the operation has none.
   */
  readonly security: readonly (readonly EndpointScheme[])[];
  /** Where it is served: any one of these, at least one. */
  readonly servers: readonly Server[];
}
