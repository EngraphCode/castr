/**
 * The definition of each endpoint of an API, as plain data: everything the document says of
 * a call of it, for a program or for a person, but for its schemas. It is made as a value,
 * and the module is that value printed, so the two cannot differ.
 *
 * The other modules hold the schemas. Each is here by its address there, which is made of
 * the operation's path and method and of the statuses, media types and names within it. An
 * operation's name is here where it has one, and is a second address there. Anything a format
 * lets be said of an operation that has no place here is refused.
 */

import { isJsonValue } from '../../../../refusals/judge.js';
import { nothingElse } from '../../../nothing-else.js';
import { resolvedIn } from '../../../shapes.js';
import { definitionAt, isPart } from '../../../root.js';
import type { Api, ApiPath, ContentEntry, Use } from '../../../boundary.js';
import type { Defined, Reused, Root } from '../../../root.js';
import { printMediaType } from '../../grammar/media-type.js';
import { printMethod } from '../../grammar/method.js';
import { printTemplate } from '../../grammar/path-template.js';
import { printStatus } from '../../grammar/status.js';
import {
  isIgnoredOfResponse,
  isIgnoredParameter,
  isSameParameter,
  repeatedHeaders,
} from '../../headers.js';
import { asConstant, constant, identifier, print, valueNode } from '../../tree.js';
import { FILED, refusedOfAny } from '../documents.js';
import { refusedFacts } from '../facts.js';
import type { FatesByKind } from '../facts.js';
import { THE_DOCUMENT, allOf, joined, mapped, notYetBuilt } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';
import { placeOf } from '../types/members.js';

import type {
  Endpoint,
  EndpointBody,
  EndpointContent,
  EndpointHeader,
  EndpointParameter,
  EndpointResponse,
  OperationPlace,
  SchemaAddress,
} from './endpoint.js';
import { nameOf, undeclaredTag, writeScheme } from './named.js';
import { writeServers } from './servers.js';

type Opened =
  | 'path-item'
  | 'operation'
  | 'parameter'
  | 'header'
  | 'body'
  | 'media'
  | 'response'
  | 'scheme'
  | 'tag';

const CARRIER = {
  description: 'written',
  required: 'written',
  deprecated: 'written',
  carried: 'written',
  example: 'not yet built',
  examples: 'not yet built',
  extensions: 'left out',
} as const;

/**
 * Of what a format defines, nothing said of an operation is left out: what has no place in an
 * endpoint is refused. A field that no format defines says nothing to a reader of endpoints, so
 * it refuses none of them. It is left out, and is so here for a report to say.
 */
const PARTS: FatesByKind<Opened> = {
  'path-item': {
    from: 'not yet built',
    summary: 'not yet built',
    description: 'not yet built',
    servers: 'written',
    parameters: 'written',
    operations: 'written',
    extensions: 'left out',
  },
  operation: {
    name: 'written',
    summary: 'written',
    description: 'written',
    tags: 'written',
    more: 'not yet built',
    parameters: 'written',
    body: 'written',
    responses: 'written',
    responsesExtensions: 'left out',
    callbacks: 'not yet built',
    deprecated: 'written',
    security: 'written',
    servers: 'written',
    extensions: 'left out',
  },
  parameter: { ...CARRIER, name: 'written', location: 'written', mayBeEmpty: 'not yet built' },
  header: CARRIER,
  body: {
    description: 'written',
    required: 'written',
    content: 'written',
    extensions: 'left out',
  },
  media: {
    // By its address.
    whole: 'written',
    each: 'not yet built',
    encodings: 'not yet built',
    example: 'not yet built',
    examples: 'not yet built',
    extensions: 'left out',
  },
  response: {
    summary: 'not yet built',
    description: 'written',
    headers: 'written',
    content: 'written',
    follows: 'not yet built',
    extensions: 'left out',
  },
  scheme: {
    description: 'written',
    deprecated: 'written',
    by: 'written',
    extensions: 'left out',
  },
  // An endpoint names its tags. What a tag is belongs to the document, and not to a call.
  tag: {
    name: 'written',
    summary: 'left out',
    description: 'left out',
    more: 'left out',
    parent: 'left out',
    kind: 'left out',
    extensions: 'left out',
  },
};

class EndpointWriter {
  readonly #root: Root;
  readonly #api: Api;

  constructor(root: Root, api: Api) {
    this.#root = root;
    this.#api = api;
  }

  write(): Written<readonly Endpoint[]> {
    const {
      paths = [],
      webhooks,
      // Each endpoint has these from the API where it states none of its own.
      servers: _servers,
      security: _security,
      // Said for a person to read.
      title: _title,
      version: _version,
      summary: _summary,
      description: _description,
      terms: _terms,
      contact: _contact,
      licence: _licence,
      more: _more,
      tags: _tags,
      extensions: _extensions,
      informationExtensions: _ofInformation,
      pathsExtensions: _ofPaths,
      componentsExtensions: _ofComponents,
      ...left
    } = this.#api;
    nothingElse(left);
    const refused = [
      ...refusedOfAny(this.#root),
      ...[...webhooks.keys()].map((name) => notYetBuilt(THE_DOCUMENT, 'webhooks', name)),
    ];
    const endpoints = allOf(paths.map((path) => this.#path(path)));
    return joined(allOf<never>(refused), endpoints, (_, all) => all.flat());
  }

  #used<K extends Opened>(kind: K, use: Use<K>, from: ModelPlace): Written<Defined<K>> {
    const { edge, instead, ...unused } = use;
    const { kind: _kind, target, ...left } = edge;
    nothingElse(unused);
    nothingElse(left);
    const to = resolvedIn(target);
    const found: Defined<K> | Reused<K> | undefined = to && definitionAt(this.#root, kind, to);
    if (found === undefined) {
      return notYetBuilt(from, 'references', 'the document does not hold the target');
    }
    if (!isPart(found)) {
      return notYetBuilt(from, 'a use of a part', FILED);
    }
    // Words given at a use stand in place of the part's own, and are refused as they are.
    const facts = { ...found.is, ...instead };
    return mapped(allOf(refusedFacts(kind, facts, PARTS[kind], placeOf(found))), () => found);
  }

  /** Each media type of a content, with the address of its schema. */
  #content(
    content: readonly ContentEntry[],
    from: ModelPlace,
    addressOf: (mediaType: string) => SchemaAddress,
  ): Written<readonly EndpointContent[]> {
    return allOf(
      content.map(({ range, media, ...left }) => {
        nothingElse(left);
        const used = this.#used('media', media, from);
        if (used.ok && used.value.is.whole === undefined) {
          return notYetBuilt(placeOf(used.value), 'content', 'no one schema for the whole of it');
        }
        const mediaType = printMediaType(range);
        return mapped(used, () => ({ mediaType, schema: addressOf(mediaType) }));
      }),
    );
  }

  #path({ path, item, ...others }: ApiPath): Written<readonly Endpoint[]> {
    nothingElse(others);
    const used = this.#used('path-item', item, THE_DOCUMENT);
    if (!used.ok) {
      return used;
    }
    const endpoints = used.value.is.operations.map(({ method, operation, ...left }) => {
      nothingElse(left);
      const place = [printTemplate(path), printMethod(method)] as const;
      return mapped(this.#operation(operation, used.value, place), (rest): Endpoint => ({
        method: place[1],
        path: place[0],
        parts: path,
        ...rest,
      }));
    });
    return allOf(endpoints);
  }

  #operation(
    use: Use<'operation'>,
    path: Defined<'path-item'>,
    place: OperationPlace,
  ): Written<Omit<Endpoint, 'method' | 'path' | 'parts'>> {
    const used = this.#used('operation', use, placeOf(path));
    if (!used.ok) {
      return used;
    }
    const at = placeOf(used.value);
    const { is } = used.value;
    const { name, summary, responses = [], security = this.#api.security } = is;
    const call = joined(
      joined(
        this.#parameters(is.parameters, at, place),
        this.#parameters(path.is.parameters, placeOf(path), place),
        withShared,
      ),
      this.#body(is.body, at, place),
      (parameters, sent) => ({ parameters, ...sent }),
    );
    const answer = joined(
      allOf(responses.map((one) => this.#response(one, at, place))),
      this.#security(security, at),
      (all, needed) => ({ responses: all, security: needed }),
    );
    const said = mapped(allOf(is.tags.map((tag) => this.#tag(tag, at))), (tags) => ({
      ...(name === undefined ? {} : { name }),
      ...(summary === undefined ? {} : { summary }),
      ...description(is),
      tags,
      deprecated: is.deprecated,
    }));
    const servers = writeServers(
      [
        [is.servers, at],
        [path.is.servers, placeOf(path)],
      ],
      this.#api,
      THE_DOCUMENT,
    );
    return joined(
      joined(said, call, (a, b) => ({ ...a, ...b })),
      joined(answer, servers, (rest, all) => ({ ...rest, servers: all })),
      (a, b) => ({ ...a, ...b }),
    );
  }

  /** A tag by its name, whether the document declares it or not. */
  #tag(edge: Use<'tag'>['edge'], from: ModelPlace): Written<string> {
    const undeclared = undeclaredTag(edge);
    if (undeclared !== undefined) {
      return { ok: true, value: undeclared };
    }
    const used = this.#used('tag', { edge }, from);
    return used.ok ? nameOf(used.value) : used;
  }

  #parameters(
    uses: readonly Use<'parameter'>[],
    from: ModelPlace,
    place: OperationPlace,
  ): Written<readonly EndpointParameter[]> {
    const parameters = allOf(
      uses.map((use) => {
        const used = this.#used('parameter', use, from);
        if (!used.ok) {
          return used;
        }
        const { name, location } = used.value.is;
        const schema = ['parameters', ...place, location, name] as const;
        return mapped(carrier(name, used.value, use, schema), (one) => ({ ...one, in: location }));
      }),
    );
    if (!parameters.ok) {
      return parameters;
    }
    const all = parameters.value.filter((one) => !isIgnoredParameter(located(one)));
    return all.some((one, index) => all.findIndex((other) => isSame(one, other)) < index)
      ? notYetBuilt(from, 'parameters', 'two of one name')
      : { ok: true, value: all };
  }

  #body(
    use: Use<'body'> | undefined,
    from: ModelPlace,
    place: OperationPlace,
  ): Written<{ readonly body?: EndpointBody }> {
    if (use === undefined) {
      return { ok: true, value: {} };
    }
    const used = this.#used('body', use, from);
    if (!used.ok) {
      return used;
    }
    const { required, content } = used.value.is;
    const written = this.#content(content, placeOf(used.value), (mediaType) => [
      'bodies',
      ...place,
      mediaType,
    ]);
    return mapped(written, (all) => ({
      body: { required, ...description(used.value.is, use), content: all },
    }));
  }

  #response(
    { on, response, ...left }: NonNullable<Defined<'operation'>['is']['responses']>[number],
    from: ModelPlace,
    place: OperationPlace,
  ): Written<EndpointResponse> {
    nothingElse(left);
    const used = this.#used('response', response, from);
    if (!used.ok) {
      return used;
    }
    const { content, headers } = used.value.is;
    const at = placeOf(used.value);
    const status = printStatus(on);
    const stated = [...headers].filter(([name]) => !isIgnoredOfResponse(name));
    if (repeatedHeaders(stated.map(([name]) => name)).length > 0) {
      return notYetBuilt(at, 'headers', 'two of one name');
    }
    const written = stated.map(([name, use]) => {
      const header = this.#used('header', use, at);
      return header.ok
        ? carrier(name, header.value, use, ['headers', ...place, status, name])
        : header;
    });
    const contents = this.#content(content, at, (mediaType) => [
      'responses',
      ...place,
      status,
      mediaType,
    ]);
    return joined(contents, allOf(written), (all, others) => ({
      status,
      ...description(used.value.is, response),
      content: all,
      headers: others,
    }));
  }

  #security(security: Api['security'], at: ModelPlace): Written<Endpoint['security']> {
    return allOf(
      security.map((requirement) =>
        allOf(
          requirement.map(({ scheme, asks, ...left }) => {
            nothingElse(left);
            const used = this.#used('scheme', { edge: scheme }, at);
            return used.ok ? writeScheme(used.value, asks) : used;
          }),
        ),
      ),
    );
  }
}

function located({ name, in: location }: EndpointParameter): Parameters<typeof isSameParameter>[0] {
  return { name, location };
}

function isSame(one: EndpointParameter, other: EndpointParameter): boolean {
  return isSameParameter(located(one), located(other));
}

/** An operation's own parameters, and those of its path that it does not replace. */
function withShared(
  own: readonly EndpointParameter[],
  shared: readonly EndpointParameter[],
): readonly EndpointParameter[] {
  return [...own, ...shared.filter((one) => !own.some((other) => isSame(one, other)))];
}

/** What is said of a part for a person to read: at its use, or else by the part itself. */
function description(
  is: { readonly description?: string },
  use?: Use<'body' | 'header' | 'parameter' | 'response'>,
): { readonly description?: string } {
  const said = use?.instead?.description ?? is.description;
  return said === undefined ? {} : { description: said };
}

function carrier(
  name: string,
  part: Defined<'parameter'> | Defined<'header'>,
  use: Use<'parameter' | 'header'>,
  schema: SchemaAddress,
): Written<EndpointHeader> {
  const { carried, required, deprecated } = part.is;
  if (carried.by === 'media') {
    return notYetBuilt(placeOf(part), 'parameters and headers', 'carried by a media type');
  }
  const { by: _by, shape: _shape, styled, ...left } = carried;
  const { style, explode, reserved, ...others } = styled;
  nothingElse(left);
  nothingElse(others);
  const said = { name, required, ...description(part.is, use), deprecated };
  return { ok: true, value: { ...said, style, explode, reserved, schema } };
}

/** The definition of every endpoint, in the order of the document, or every refusal. */
export function endpointsOf(root: Root): Written<readonly Endpoint[]> {
  const { entry } = root;
  return entry.entry === 'api'
    ? new EndpointWriter(root, entry.api).write()
    : notYetBuilt(placeOf({ id: entry.at }), 'endpoints', 'a document of one shape');
}

/** The text of the module, which exports them as `endpoints`, each fact typed as itself. */
export function writeEndpointsModule(root: Root): Written<string> {
  return mapped(endpointsOf(root), (endpoints) => {
    if (!isJsonValue(endpoints)) {
      throw new TypeError('an endpoint is not plain data');
    }
    const value = asConstant(valueNode(endpoints));
    return print([constant(identifier('endpoints'), value, 'exported')]);
  });
}
