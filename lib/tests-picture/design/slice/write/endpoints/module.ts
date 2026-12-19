/**
 * The definition of each endpoint of an API, as plain data: everything that a call of it
 * needs and that no schema says. It is made as a value, and the module is that value
 * printed, so the two cannot differ.
 *
 * Schemas are not here. The other modules hold them, at addresses made of the operation's
 * name and of the statuses, media types and names that are here. What is said for a person
 * to read is left out; anything else with no place here is refused.
 */

import { factory } from 'typescript';

import { isJsonValue } from '../../../../refusals/judge.js';
import { DOCUMENT } from '../../../build.js';
import type { TemplatePart } from '../../../model.js';
import { definitionAt } from '../../../root.js';
import type { Defined, Kind, Root, RootApi, RootCarried, RootPath, UseOf } from '../../../root.js';
import { printMediaType } from '../../grammar/media-type.js';
import { printStatus } from '../../grammar/status.js';
import {
  isIgnoredOfResponse,
  isIgnoredParameter,
  isSameParameter,
  repeatedHeaders,
} from '../../headers.js';
import { constant, identifier, print, valueNode } from '../../tree.js';
import { allOf, joined, mapped, notYetBuilt } from '../refusal.js';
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

const THE_DOCUMENT: ModelPlace = { definition: { resource: DOCUMENT, place: [] }, steps: [] };

/** What is said for a person to read, and changes no call. */
const TO_READ = ['summary', 'description', 'tags', 'more', 'deprecated', 'examples', 'extensions'];

function isSaid(value: unknown): boolean {
  return value !== undefined && value !== false && !(value instanceof Map && value.size === 0);
}

/** A refusal for each thing said of a part that is neither written here nor only to read. */
function others<K extends Kind>(
  kind: K,
  part: Defined<K>,
  written: readonly (keyof Defined<K>['is'])[],
): Written<Defined<K>> {
  const known = new Set<PropertyKey>([...written, ...TO_READ]);
  const refused = Object.entries(part.is)
    .filter(([field, value]) => !known.has(field) && isSaid(value))
    .map(([field]) => notYetBuilt(placeOf(part), kind, field));
  return mapped(allOf(refused), () => part);
}

class EndpointWriter {
  readonly #root: Root;
  readonly #api: RootApi;

  constructor(root: Root, api: RootApi) {
    this.#root = root;
    this.#api = api;
  }

  write(): Written<readonly Endpoint[]> {
    const { paths = [], webhooks } = this.#api;
    const refused = [...webhooks.keys()].map((name) => notYetBuilt(THE_DOCUMENT, 'webhooks', name));
    const endpoints = allOf(paths.map((path) => this.#path(path)));
    return joined(allOf<never>(refused), endpoints, (_, all) => all.flat());
  }

  #used<K extends Kind>(
    kind: K,
    { edge: { target } }: UseOf<K>,
    from: ModelPlace,
    written: readonly (keyof Defined<K>['is'])[],
  ): Written<Defined<K>> {
    const found =
      target.state === 'resolved' ? definitionAt(this.#root, kind, target.to) : undefined;
    return found === undefined
      ? notYetBuilt(from, 'references', 'the document does not hold the target')
      : others(kind, found, written);
  }

  #path({ template, path, item }: RootPath): Written<readonly Endpoint[]> {
    const used = this.#used('path-item', item, THE_DOCUMENT, [
      'parameters',
      'operations',
      'servers',
    ]);
    if (!used.ok) {
      return used;
    }
    const at = placeOf(used.value);
    const shared = this.#parameters(used.value.is.parameters, at);
    const endpoints = used.value.is.operations.map(({ method, operation }) =>
      joined(
        shared,
        this.#operation(operation, used.value),
        (given, { parameters, ...rest }): Endpoint => ({
          method: method.method === 'other' ? method.token : method.method,
          path: template,
          parts: path,
          ...rest,
          parameters: withShared(parameters, given),
        }),
      ),
    );
    return allOf(endpoints);
  }

  /** An operation, with its own parameters only. */
  #operation(
    use: UseOf<'operation'>,
    path: Defined<'path-item'>,
  ): Written<Omit<Endpoint, 'method' | 'path' | 'parts'>> {
    const used = this.#used('operation', use, placeOf(path), [
      'name',
      'parameters',
      'body',
      'responses',
      'security',
      'servers',
    ]);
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
        const used = this.#used('parameter', use, from, [
          'name',
          'location',
          'required',
          'carried',
        ]);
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
    const used = this.#used('body', use, from, ['required', 'content']);
    return mapped(used, ({ is: { required, content } }) => ({
      body: { required, content: content.map(({ range }) => printMediaType(range)) },
    }));
  }

  #response(
    { on, response }: NonNullable<Defined<'operation'>['is']['responses']>[number],
    from: ModelPlace,
  ): Written<Answer> {
    const used = this.#used('response', response, from, ['headers', 'content']);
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
      const header = this.#used('header', use, at, ['required', 'carried']);
      return header.ok ? carrier(name, header.value) : header;
    });
    return mapped(allOf(written), (all) => ({
      status: printStatus(on),
      content: content.map(({ range }) => printMediaType(range)),
      headers: all,
    }));
  }

  #security(security: RootApi['security'], at: ModelPlace): Written<Endpoint['security']> {
    return allOf(
      security.map((requirement) =>
        allOf(
          requirement.map(({ scheme, asks }) => {
            const used = this.#used('scheme', { edge: scheme }, at, ['by']);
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
  return step?.step === 'part'
    ? { ok: true, value: step.name }
    : notYetBuilt(placeOf(scheme), 'security', 'a scheme with no name');
}

function carrier(name: string, part: Defined<'parameter'> | Defined<'header'>): Written<Header> {
  const { carried, required } = part.is;
  return carried.by === 'shape'
    ? { ok: true, value: { name, required, ...carried.styled } }
    : notYetBuilt(placeOf(part), 'parameters and headers', 'carried by a media type');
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
