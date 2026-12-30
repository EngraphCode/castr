/**
 * The canonical form of a whole description: every shape in it, every value it gives and every
 * list whose order says nothing, in one form, so that two descriptions of one meaning compare
 * as equal. It is for comparing, and never for writing.
 *
 * What OpenAPI keys by a name has no order there: paths, the operations of a path, responses,
 * the content of a body or a response, the schemes of one requirement. The model holds each as a
 * list, because its keys are values, and the list is put in one order here. So are definitions,
 * which are found by their identities, the other names of one, and what a scheme is asked for.
 * What OpenAPI gives as a list stays as it is: parameters, servers, tags, and the requirements
 * any one of which is enough. The calls of a callback stay too, for a step into one counts them.
 *
 * The record is left as it is. It is no part of what a description means, so whoever compares
 * two descriptions leaves it out.
 */

import type { Api, Carried, Media } from './boundary.js';
import { canonical } from './canonical.js';
import { constantOfOneForm } from './exact.js';
import { nothingElse } from './nothing-else.js';
import { inOneOrder } from './order.js';
import { isPart } from './root.js';
import type { Defined, Definitions, Kind, Reused, Root } from './root.js';
import { eachOf } from './shapes.js';
import type { Extensions } from './types/extensions.js';
import type { Link } from './types/link.js';
import type { Reusable } from './types/use.js';
import type { Passed } from './types/runtime.js';
import type { Server } from './types/server.js';

type Is<K extends Kind> = Defined<K>['is'];
type Security = Api['security'];
type Encodings = NonNullable<Media['encodings']>;
type Encoding = NonNullable<Extract<Encodings, { readonly by: 'position' }>['after']>;
type ExampleValue = Is<'example'>['value'];
type SchemeBy = Is<'scheme'>['by'];

function extended(extensions: Extensions): Extensions {
  return new Map([...extensions].map(([name, value]) => [name, constantOfOneForm(value)]));
}

function link({ url, description, extensions, ...left }: Link): Link {
  nothingElse(left);
  return {
    url,
    ...(description === undefined ? {} : { description }),
    extensions: extended(extensions),
  };
}

function server({ variables, extensions, ...words }: Server): Server {
  const { address: _address, name: _name, description: _description, ...left } = words;
  nothingElse(left);
  const described = [...variables].map(([key, { extensions: added, ...variable }]) => {
    const { default: _default, allowed: _allowed, description: _about, ...others } = variable;
    nothingElse(others);
    return [key, { ...variable, extensions: extended(added) }] as const;
  });
  return { ...words, variables: new Map(described), extensions: extended(extensions) };
}

function security(requirements: Security): Security {
  return requirements.map((requirement) =>
    inOneOrder(
      requirement.map(({ scheme, asks, ...left }) => {
        nothingElse(left);
        return { scheme, asks: inOneOrder(asks) };
      }),
    ),
  );
}

function carried(one: Carried): Carried {
  if (one.by === 'media') {
    return one;
  }
  const { by, shape, styled, ...left } = one;
  nothingElse(left);
  return { by, shape: canonical(shape), styled };
}

function encoding({ within, extensions, ...facts }: Encoding): Encoding {
  const { styled: _styled, ranges: _ranges, headers: _headers, ...left } = facts;
  nothingElse(left);
  return {
    ...facts,
    ...(within === undefined ? {} : { within: encodings(within) }),
    extensions: extended(extensions),
  };
}

function encodings(all: Encodings): Encodings {
  if (all.by === 'name') {
    const { by, names, ...left } = all;
    nothingElse(left);
    return { by, names: new Map([...names].map(([name, one]) => [name, encoding(one)])) };
  }
  const { by, positions, after, ...left } = all;
  nothingElse(left);
  return {
    by,
    positions: positions.map(encoding),
    ...(after === undefined ? {} : { after: encoding(after) }),
  };
}

function exampleValue(value: ExampleValue): ExampleValue {
  switch (value.given) {
    case 'data':
    case 'data and serialised':
    case 'data and elsewhere':
      return { ...value, data: constantOfOneForm(value.data) };
    case 'unsaid':
      return { ...value, value: constantOfOneForm(value.value) };
    case 'serialised':
    case 'elsewhere':
    case 'nothing':
      return value;
  }
}

function passed(value: Passed): Passed {
  return value.passed === 'constant' ? { ...value, value: constantOfOneForm(value.value) } : value;
}

/** A thing of which only the added fields may be written two ways. */
function adding<Thing extends { readonly extensions: Extensions }>(one: Thing): Thing {
  return { ...one, extensions: extended(one.extensions) };
}

function schemeBy(by: SchemeBy): SchemeBy {
  if (by.scheme !== 'oauth2') {
    return by;
  }
  const { implicit, password, clientCredentials, authorisationCode, ...others } = by;
  const { deviceAuthorisation, flowsExtensions, ...facts } = others;
  const { scheme: _scheme, metadata: _metadata, ...left } = facts;
  nothingElse(left);
  return {
    ...facts,
    flowsExtensions: extended(flowsExtensions),
    ...(implicit && { implicit: adding(implicit) }),
    ...(password && { password: adding(password) }),
    ...(clientCredentials && { clientCredentials: adding(clientCredentials) }),
    ...(authorisationCode && { authorisationCode: adding(authorisationCode) }),
    ...(deviceAuthorisation && { deviceAuthorisation: adding(deviceAuthorisation) }),
  };
}

function pathItem({ operations, servers, extensions, ...facts }: Is<'path-item'>): Is<'path-item'> {
  const { from: _from, parameters: _parameters, ...words } = facts;
  const { summary: _summary, description: _description, ...left } = words;
  nothingElse(left);
  return {
    ...facts,
    operations: inOneOrder(operations),
    ...(servers === undefined ? {} : { servers: servers.map(server) }),
    extensions: extended(extensions),
  };
}

function operation(one: Is<'operation'>): Is<'operation'> {
  const { responses, security: asked, servers, more, ...others } = one;
  const { extensions, responsesExtensions, ...facts } = others;
  const { name: _name, tags: _tags, parameters: _parameters, body: _body, ...further } = facts;
  const { callbacks: _callbacks, deprecated: _deprecated, ...words } = further;
  const { summary: _summary, description: _description, ...left } = words;
  nothingElse(left);
  return {
    ...facts,
    ...(responses === undefined ? {} : { responses: inOneOrder(responses) }),
    ...(asked === undefined ? {} : { security: security(asked) }),
    ...(servers === undefined ? {} : { servers: servers.map(server) }),
    ...(more === undefined ? {} : { more: link(more) }),
    extensions: extended(extensions),
    responsesExtensions: extended(responsesExtensions),
  };
}

function header({ carried: held, example, extensions, ...facts }: Is<'header'>): Is<'header'> {
  const { description: _description, required: _required, deprecated: _old, ...others } = facts;
  const { examples: _examples, ...left } = others;
  nothingElse(left);
  return {
    ...facts,
    carried: carried(held),
    ...(example === undefined ? {} : { example: constantOfOneForm(example) }),
    extensions: extended(extensions),
  };
}

function parameter(one: Is<'parameter'>): Is<'parameter'> {
  const { name, location, mayBeEmpty, ...carrier } = one;
  const { carried: _carried, example: _example, examples: _examples, ...facts } = carrier;
  const { required: _required, deprecated: _old, description: _about, ...others } = facts;
  const { extensions: _extensions, ...left } = others;
  nothingElse(left);
  return { name, location, mayBeEmpty, ...header(carrier) };
}

function body({ content, extensions, ...facts }: Is<'body'>): Is<'body'> {
  const { description: _description, required: _required, ...left } = facts;
  nothingElse(left);
  return { ...facts, content: inOneOrder(content), extensions: extended(extensions) };
}

function media(one: Is<'media'>): Is<'media'> {
  const { whole, each, encodings: parts, example, examples, extensions, ...left } = one;
  nothingElse(left);
  return {
    ...(whole === undefined ? {} : { whole: canonical(whole) }),
    ...(each === undefined ? {} : { each: canonical(each) }),
    ...(parts === undefined ? {} : { encodings: encodings(parts) }),
    ...(example === undefined ? {} : { example: constantOfOneForm(example) }),
    examples,
    extensions: extended(extensions),
  };
}

function response({ content, extensions, ...facts }: Is<'response'>): Is<'response'> {
  const { headers: _headers, follows: _follows, ...words } = facts;
  const { summary: _summary, description: _description, ...left } = words;
  nothingElse(left);
  return { ...facts, content: inOneOrder(content), extensions: extended(extensions) };
}

function example({ value, extensions, ...words }: Is<'example'>): Is<'example'> {
  const { summary: _summary, description: _description, ...left } = words;
  nothingElse(left);
  return { ...words, value: exampleValue(value), extensions: extended(extensions) };
}

function follow(one: Is<'follow'>): Is<'follow'> {
  const { parameters, body: sent, server: its, extensions, ...facts } = one;
  const { operation: _operation, description: _description, ...left } = facts;
  nothingElse(left);
  return {
    ...facts,
    parameters: parameters.map(({ value, ...place }) => {
      const { name: _name, location: _location, ...others } = place;
      nothingElse(others);
      return { ...place, value: passed(value) };
    }),
    ...(sent === undefined ? {} : { body: passed(sent) }),
    ...(its === undefined ? {} : { server: server(its) }),
    extensions: extended(extensions),
  };
}

function callback({ calls, extensions, ...left }: Is<'callback'>): Is<'callback'> {
  nothingElse(left);
  return { calls, extensions: extended(extensions) };
}

function scheme({ by, extensions, ...facts }: Is<'scheme'>): Is<'scheme'> {
  const { description: _description, deprecated: _deprecated, ...left } = facts;
  nothingElse(left);
  return { ...facts, by: schemeBy(by), extensions: extended(extensions) };
}

function tag({ more, extensions, ...facts }: Is<'tag'>): Is<'tag'> {
  const { name: _name, parent: _parent, kind: _kind, ...words } = facts;
  const { summary: _summary, description: _description, ...left } = words;
  nothingElse(left);
  return {
    ...facts,
    ...(more === undefined ? {} : { more: link(more) }),
    extensions: extended(extensions),
  };
}

function defined<K extends Kind>(
  { id, aliases, is, ...left }: Defined<K>,
  form: (is: Is<K>) => Is<K>,
): Defined<K> {
  nothingElse(left);
  return { id, aliases: inOneOrder(aliases), is: form(is) };
}

function things<K extends Kind>(
  list: readonly Defined<K>[],
  form: (is: Is<K>) => Is<K>,
): readonly Defined<K>[] {
  return inOneOrder(list.map((one) => defined(one, form)));
}

/** The same of a kind of which a use may be filed. Its words are text, and have one form. */
function filings<K extends Reusable>(
  list: readonly (Defined<K> | Reused<K>)[],
  form: (is: Is<K>) => Is<K>,
): readonly (Defined<K> | Reused<K>)[] {
  return inOneOrder(
    list.map((one) =>
      isPart(one) ? defined(one, form) : { ...one, aliases: inOneOrder(one.aliases) },
    ),
  );
}

function definitionsOf(all: Definitions): Definitions {
  return {
    shape: things<'shape'>(all.shape, canonical),
    'path-item': things<'path-item'>(all['path-item'], pathItem),
    operation: things<'operation'>(all.operation, operation),
    parameter: filings<'parameter'>(all.parameter, parameter),
    header: filings<'header'>(all.header, header),
    body: filings<'body'>(all.body, body),
    media: things<'media'>(all.media, media),
    response: filings<'response'>(all.response, response),
    example: filings<'example'>(all.example, example),
    follow: filings<'follow'>(all.follow, follow),
    callback: things<'callback'>(all.callback, callback),
    scheme: filings<'scheme'>(all.scheme, scheme),
    tag: things<'tag'>(all.tag, tag),
  };
}

function apiOf(api: Api): Api {
  const { contact, licence, more, servers, security: asked, paths, ...others } = api;
  const { extensions, informationExtensions, componentsExtensions, ...further } = others;
  const { pathsExtensions, ...facts } = further;
  const { title: _title, version: _version, terms: _terms, tags: _tags, ...rest } = facts;
  const { webhooks: _webhooks, summary: _summary, description: _description, ...left } = rest;
  nothingElse(left);
  return {
    ...facts,
    ...(contact === undefined ? {} : { contact: adding(contact) }),
    ...(licence === undefined ? {} : { licence: adding(licence) }),
    ...(more === undefined ? {} : { more: link(more) }),
    servers: servers.map(server),
    security: security(asked),
    ...(paths === undefined ? {} : { paths: inOneOrder(paths) }),
    extensions: extended(extensions),
    informationExtensions: extended(informationExtensions),
    componentsExtensions: extended(componentsExtensions),
    pathsExtensions: extended(pathsExtensions),
  };
}

function documentsOf(documents: NonNullable<Root['documents']>): NonNullable<Root['documents']> {
  if (documents.made === 'of one') {
    return documents;
  }
  const { others, ...facts } = documents;
  const { made: _made, entry: _entry, ...left } = facts;
  nothingElse(left);
  return {
    ...facts,
    others: eachOf(others, ({ says, ...source }) => ({
      ...source,
      ...(says === undefined ? {} : { says: apiOf(says) }),
    })),
  };
}

/** The canonical form of a whole description. */
export function canonicalRoot(root: Root): Root {
  const { entry, definitions, resources, documents, record, ...left } = root;
  nothingElse(left);
  return {
    entry: entry.entry === 'api' ? { ...entry, api: apiOf(entry.api) } : entry,
    definitions: definitionsOf(definitions),
    resources: inOneOrder(resources),
    ...(documents === undefined ? {} : { documents: documentsOf(documents) }),
    record,
  };
}
