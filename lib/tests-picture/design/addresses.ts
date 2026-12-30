/**
 * The two kinds of address a description holds, told apart by where each stands.
 *
 * OpenAPI 3.2.1, "Relative References in API Description URIs": a URI "used as references
 * within an OpenAPI Description, or to external documentation or other supplementary
 * information such as a license" is resolved as an identifier. "Relative References in API
 * URLs": "API endpoints are by definition accessed as locations", and "RFC3986's base URI
 * rules for the OpenAPI document do not apply". So the field an address stands in says which
 * kind it is, and no address says so itself.
 */

/** What an address is for, and what a relative one is completed from. */
type Purpose =
  /** It names a thing. A relative one is completed from what identifies its document. */
  | 'identifies'
  /** It is where a request goes. A relative one is completed from a server's address. */
  | 'locates'
  /** It is where the API is. A relative one is completed from where its document was got. */
  | 'locates a server'
  /** It is where a document was got, and is never relative. */
  | 'locates a document';

/** Each place in the types that holds an address. */
export const PURPOSES: Readonly<Record<string, Purpose>> = {
  'Api.contact.url': 'identifies',
  'Api.licence.held.url': 'identifies',
  'Api.terms': 'identifies',
  'Documents.entry.from': 'locates a document',
  'Example.value[data and elsewhere].url': 'identifies',
  'Example.value[elsewhere].url': 'identifies',
  'Flow.refresh': 'locates',
  'Link.url': 'identifies',
  'ResourceId[identified].as': 'identifies',
  'Scheme.by.authorisationCode.authorise': 'locates',
  'Scheme.by.authorisationCode.token': 'locates',
  'Scheme.by.clientCredentials.token': 'locates',
  'Scheme.by.deviceAuthorisation.device': 'locates',
  'Scheme.by.deviceAuthorisation.token': 'locates',
  'Scheme.by.discovery': 'locates',
  'Scheme.by.implicit.authorise': 'locates',
  'Scheme.by.metadata': 'locates',
  'Scheme.by.password.token': 'locates',
  'Server.address': 'locates a server',
  'SourceDocument.from': 'locates a document',
};
