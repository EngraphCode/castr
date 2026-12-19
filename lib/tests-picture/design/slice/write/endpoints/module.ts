/**
 * The definition of each endpoint of an API, as plain data: everything that a call of it
 * needs and that no schema says. It is made as a value, and the module is that value
 * printed, so the two cannot differ.
 *
 * Schemas are not here. The other modules hold them, at addresses made of the operation's
 * path and method and of the statuses, media types and names that are here. An operation's
 * name is here where it has one, and is a second address there. What is said for a person
 * to read is left out; anything else with no place here is refused.
 */

import { factory } from 'typescript';

import { isJsonValue } from '../../../../refusals/judge.js';
import type { TemplatePart } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { resolvedIn } from '../../../shapes.js';
import { definitionAt } from '../../../root.js';
import type {
  Defined,
  Root,
  RootApi,
  RootCarried,
  RootContent,
  RootPath,
  UseOf,
} from '../../../root.js';
import { printMediaType } from '../../grammar/media-type.js';
import { printMethod } from '../../grammar/method.js';
import { printStatus } from '../../grammar/status.js';
import {
  isIgnoredOfResponse,
  isIgnoredParameter,
  isSameParameter,
  repeatedHeaders,
} from '../../headers.js';
import { constant, identifier, print, valueNode } from '../../tree.js';
import { refusedDocuments } from '../documents.js';
import { refusedFacts } from '../facts.js';
import type { FatesByKind } from '../facts.js';
import { THE_DOCUMENT, allOf, joined, mapped, notYetBuilt } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';
import { placeOf } from '../types/members.js';

import { writeServers } from './servers.js';
import type { Server } from './servers.js';

type Styled = Extract<RootCarried, { readonly by: 'shape' }>['styled'];

/** A header: its name, whether it is always there, and how its value is written as text. */
interface Header extends Styled {
  readonly name: string;
  readonly required: boolean;
}

interface Parameter extends Header {
  readonly in: Defined<'parameter'>['is']['location'];
}

interface Answer {
  /** A code, or `4XX` and its like for a class, or `default` for all the rest. */
  readonly status: string;
  /** The media types of its content, none where it has no content. */
  readonly content: readonly string[];
  readonly headers: readonly Header[];
}

interface Required {
  readonly scheme: string;
  readonly asks: readonly string[];
}

export interface Endpoint {
  readonly method: string;
  /** The path's own template. `parts` is the same, read. */
  readonly path: string;
  readonly parts: readonly TemplatePart[];
  /** A second address of the operation, where its source names it. */
  readonly name?: string;
  /** Its own, and those its path gives that it does not replace. */
  readonly parameters: readonly Parameter[];
  readonly body?: { readonly required: boolean; readonly content: readonly string[] };
  /** Not there where the document states none of them. */
  readonly responses?: readonly Answer[];
  /**
   * Any one of these lets a caller in, and each needs every scheme in it. One that is empty
   * asks for nothing, and so does an empty list. It is the API's where the operation has none.
   */
  readonly security: readonly (readonly Required[])[];
  /** Where it is served: any one of these, at least one. */
  readonly servers: readonly Server[];
}

type Opened =
  'path-item' | 'operation' | 'parameter' | 'header' | 'body' | 'media' | 'response' | 'scheme';

const CARRIER = {
  description: 'left out',
  required: 'written',
  deprecated: 'left out',
  carried: 'written',
  example: 'left out',
  examples: 'left out',
  extensions: 'left out',
} as const;

/** What is left out is said for a person to read, and changes no call, or is a schema. */
const PARTS: FatesByKind<Opened> = {
  'path-item': {
    from: 'not yet built',
    summary: 'left out',
    description: 'left out',
    servers: 'written',
    parameters: 'written',
    operations: 'written',
    extensions: 'left out',
  },
  operation: {
    name: 'written',
    summary: 'left out',
    description: 'left out',
    tags: 'left out',
    more: 'left out',
    parameters: 'written',
    body: 'written',
    responses: 'written',
    responsesExtensions: 'left out',
    callbacks: 'not yet built',
    deprecated: 'left out',
    security: 'written',
    servers: 'written',
    extensions: 'left out',
  },
  parameter: { ...CARRIER, name: 'written', location: 'written', mayBeEmpty: 'not yet built' },
  header: CARRIER,
  body: {
    description: 'left out',
    required: 'written',
    content: 'written',
    extensions: 'left out',
  },
  media: {
    whole: 'left out',
    each: 'left out',
    encodings: 'not yet built',
    example: 'left out',
    examples: 'left out',
    extensions: 'left out',
  },
  response: {
    summary: 'left out',
    description: 'left out',
    headers: 'written',
    content: 'written',
    follows: 'not yet built',
    extensions: 'left out',
  },
  scheme: {
    description: 'left out',
    deprecated: 'left out',
    by: 'left out',
    extensions: 'left out',
  },
};

class EndpointWriter {
  readonly #root: Root;
  readonly #api: RootApi;

  constructor(root: Root, api: RootApi) {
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
      ...refusedDocuments(this.#root),
      ...[...webhooks.keys()].map((name) => notYetBuilt(THE_DOCUMENT, 'webhooks', name)),
    ];
    const endpoints = allOf(paths.map((path) => this.#path(path)));
    return joined(allOf<never>(refused), endpoints, (_, all) => all.flat());
  }

  #used<K extends Opened>(kind: K, use: UseOf<K>, from: ModelPlace): Written<Defined<K>> {
    // Words given at a use, in place of the part's own, are for a person to read.
    const { edge, instead: _instead, ...unused } = use;
    const { kind: _kind, target, ...left } = edge;
    nothingElse(unused);
    nothingElse(left);
    const to = resolvedIn(target);
    const found = to && definitionAt(this.#root, kind, to);
    return found === undefined
      ? notYetBuilt(from, 'references', 'the document does not hold the target')
      : mapped(allOf(refusedFacts(kind, found.is, PARTS[kind], placeOf(found))), () => found);
  }

  /** The media types of a content. */
  #content(content: readonly RootContent[], from: ModelPlace): Written<readonly string[]> {
    return allOf(
      content.map(({ range, media, ...left }) => {
        nothingElse(left);
        return mapped(this.#used('media', media, from), () => printMediaType(range));
      }),
    );
  }

  #path({ template, path, item, ...others }: RootPath): Written<readonly Endpoint[]> {
    nothingElse(others);
    const used = this.#used('path-item', item, THE_DOCUMENT);
    if (!used.ok) {
      return used;
    }
    const at = placeOf(used.value);
    const shared = this.#parameters(used.value.is.parameters, at);
    const endpoints = used.value.is.operations.map(({ method, operation, ...left }) => {
      nothingElse(left);
      return joined(
        shared,
        this.#operation(operation, used.value),
        (given, { parameters, ...rest }): Endpoint => ({
          method: printMethod(method),
          path: template,
          parts: path,
          ...rest,
          parameters: withShared(parameters, given),
        }),
      );
    });
    return allOf(endpoints);
  }

  /** An operation, with its own parameters only. */
  #operation(
    use: UseOf<'operation'>,
    path: Defined<'path-item'>,
  ): Written<Omit<Endpoint, 'method' | 'path' | 'parts'>> {
    const used = this.#used('operation', use, placeOf(path));
    if (!used.ok) {
      return used;
    }
    const at = placeOf(used.value);
    const { name, parameters, body, responses, security = this.#api.security } = used.value.is;
    const call = joined(this.#parameters(parameters, at), this.#body(body, at), (all, sent) => ({
      ...(name === undefined ? {} : { name }),
      parameters: all,
      ...sent,
    }));
    const answer = joined(
      allOf((responses ?? []).map((one) => this.#response(one, at))),
      this.#security(security, at),
      (all, needed) => ({ ...(responses && { responses: all }), security: needed }),
    );
    const servers = writeServers(
      [
        [used.value.is.servers, at],
        [path.is.servers, placeOf(path)],
      ],
      this.#api,
      THE_DOCUMENT,
    );
    return joined(
      joined(call, answer, (a, b) => ({ ...a, ...b })),
      servers,
      (rest, all) => ({ ...rest, servers: all }),
    );
  }

  #parameters(
    uses: readonly UseOf<'parameter'>[],
    from: ModelPlace,
  ): Written<readonly Parameter[]> {
    const parameters = allOf(
      uses.map((use) => {
        const used = this.#used('parameter', use, from);
        return used.ok
          ? mapped(carrier(used.value.is.name, used.value), (one) => ({
              ...one,
              in: used.value.is.location,
            }))
          : used;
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

  #body(use: UseOf<'body'> | undefined, from: ModelPlace): Written<Pick<Endpoint, 'body'>> {
    if (use === undefined) {
      return { ok: true, value: {} };
    }
    const used = this.#used('body', use, from);
    if (!used.ok) {
      return used;
    }
    const { required, content } = used.value.is;
    return mapped(this.#content(content, placeOf(used.value)), (types) => ({
      body: { required, content: types },
    }));
  }

  #response(
    { on, response, ...left }: NonNullable<Defined<'operation'>['is']['responses']>[number],
    from: ModelPlace,
  ): Written<Answer> {
    nothingElse(left);
    const used = this.#used('response', response, from);
    if (!used.ok) {
      return used;
    }
    const { content, headers } = used.value.is;
    const at = placeOf(used.value);
    const stated = [...headers].filter(([name]) => !isIgnoredOfResponse(name));
    if (repeatedHeaders(stated.map(([name]) => name)).length > 0) {
      return notYetBuilt(at, 'headers', 'two of one name');
    }
    const written = stated.map(([name, use]) => {
      const header = this.#used('header', use, at);
      return header.ok ? carrier(name, header.value) : header;
    });
    return joined(this.#content(content, at), allOf(written), (types, all) => ({
      status: printStatus(on),
      content: types,
      headers: all,
    }));
  }

  #security(security: RootApi['security'], at: ModelPlace): Written<Endpoint['security']> {
    return allOf(
      security.map((requirement) =>
        allOf(
          requirement.map(({ scheme, asks, ...left }) => {
            nothingElse(left);
            const used = this.#used('scheme', { edge: scheme }, at);
            return used.ok
              ? mapped(nameOfScheme(used.value), (name) => ({ scheme: name, asks }))
              : used;
          }),
        ),
      ),
    );
  }
}

function located({ name, in: location }: Parameter): Parameters<typeof isSameParameter>[0] {
  return { name, location };
}

function isSame(one: Parameter, other: Parameter): boolean {
  return isSameParameter(located(one), located(other));
}

/** An operation's own parameters, and those of its path that it does not replace. */
function withShared(own: readonly Parameter[], shared: readonly Parameter[]): readonly Parameter[] {
  return [...own, ...shared.filter((one) => !own.some((other) => isSame(one, other)))];
}

function nameOfScheme(scheme: Defined<'scheme'>): Written<string> {
  const step = scheme.id.place.at(-1);
  if (step?.step !== 'part') {
    return notYetBuilt(placeOf(scheme), 'security', 'a scheme with no name');
  }
  const { step: _step, kind: _kind, name, ...left } = step;
  nothingElse(left);
  return { ok: true, value: name };
}

function carrier(name: string, part: Defined<'parameter'> | Defined<'header'>): Written<Header> {
  const { carried, required } = part.is;
  if (carried.by === 'media') {
    return notYetBuilt(placeOf(part), 'parameters and headers', 'carried by a media type');
  }
  const { by: _by, shape: _shape, styled, ...left } = carried;
  const { style, explode, reserved, ...others } = styled;
  nothingElse(left);
  nothingElse(others);
  return { ok: true, value: { name, required, style, explode, reserved } };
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
    const value = factory.createAsExpression(
      valueNode(endpoints),
      factory.createTypeReferenceNode('const'),
    );
    return print([constant(identifier('endpoints'), value, 'exported')]);
  });
}
