/**
 * The types of the parts of an API's boundaries, by the rows of Appendix B.4: what an
 * operation takes, in four places and in a body, and what each of its responses gives.
 */

import type { Carried, ContentEntry, Use } from '../../../boundary.js';
import type { TypeNode } from 'typescript';

import { nothingElse } from '../../../nothing-else.js';
import { resolvedIn } from '../../../shapes.js';
import { definitionAt, isPart } from '../../../root.js';
import type { Defined, Reused, Root } from '../../../root.js';
import { printMediaType } from '../../grammar/media-type.js';
import {
  isIgnoredOfResponse,
  isIgnoredParameter,
  isSameParameter,
  repeatedHeaders,
} from '../../headers.js';
import { allOf, mapped, notYetBuilt } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import { FILED } from '../documents.js';
import { refusedFacts } from './facts.js';
import type { WrittenKind } from './facts.js';
import { absent, keyOf, placeOf, required, typeOfAll, typeOfMembers } from './members.js';
import type { Member } from './members.js';
import type { Scope } from './scope.js';

type Parameter = Defined<'parameter'>;

const LOCATIONS = ['query', 'header', 'path', 'cookie'] as const;

/** The kinds of part that hold a shape, or a part that does. */
const HOLDS_SHAPES = [
  'path-item',
  'parameter',
  'header',
  'body',
  'media',
  'response',
  'callback',
] as const;

/**
 * A refusal for each part a description files under a name, used or not. It must stay
 * named, and the maps that would hold it have no row yet.
 */
export function refusedNamedParts({ definitions }: Root): Written<never>[] {
  return HOLDS_SHAPES.flatMap((kind) =>
    definitions[kind]
      .filter(({ id }) => id.place[0]?.step === 'part')
      .map((one) => notYetBuilt(placeOf(one), 'named parts', kind)),
  );
}

/** The type of a path's own parameters: each is written in the path's operations instead. */
export function noParameters(): Member {
  return required('parameters', typeOfMembers(LOCATIONS.map(absent)));
}

/** Writes each part once, however often it is used, so that it is refused once too. */
export class PartWriter {
  readonly #root: Root;
  readonly #scope: Scope;
  readonly #written = new Map<Defined<WrittenKind>, Written<TypeNode>>();

  constructor(root: Root, scope: Scope) {
    this.#root = root;
    this.#scope = scope;
  }

  /** The definition a use is of. */
  used<K extends WrittenKind>(kind: K, use: Use<K>, from: ModelPlace): Written<Defined<K>> {
    // Words given at a use, in place of the part's own, are not in a type.
    const { edge, instead: _instead, ...unused } = use;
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
    return mapped(allOf(refusedFacts(kind, found.is, placeOf(found))), () => found);
  }

  /** The type of an operation, with the parameters its path gives every operation. */
  operation(operation: Defined<'operation'>, shared: readonly Parameter[]): Written<TypeNode> {
    return this.#once(operation, () => {
      const at = placeOf(operation);
      const members = [
        this.#parameters(operation, shared),
        this.#body(operation.is.body, at),
        mapped(this.#responses(operation), (type) => required('responses', type)),
      ];
      return typeOfAll(members, at);
    });
  }

  #once<K extends WrittenKind>(
    part: Defined<K>,
    write: () => Written<TypeNode>,
  ): Written<TypeNode> {
    const met = this.#written.get(part);
    const written = met ?? write();
    this.#written.set(part, written);
    return written;
  }

  #parameters(operation: Defined<'operation'>, shared: readonly Parameter[]): Written<Member> {
    const at = placeOf(operation);
    const stated = allOf(operation.is.parameters.map((use) => this.used('parameter', use, at)));
    if (!stated.ok) {
      return stated;
    }
    const own = stated.value;
    const others = shared.filter(
      (one) => !own.some((stated) => isSameParameter(stated.is, one.is)),
    );
    const all = [...own, ...others].filter(({ is }) => !isIgnoredParameter(is));
    const locations = [
      ...all
        .filter(({ is }) => is.location === 'whole-query')
        .map((one) => notYetBuilt(placeOf(one), 'parameters', 'the whole query as one value')),
      ...LOCATIONS.map((location) =>
        this.#location(
          location,
          all.filter(({ is }) => is.location === location),
          at,
        ),
      ),
    ];
    return mapped(typeOfAll(locations, at), (type) => required('parameters', type));
  }

  #location(key: string, here: readonly Parameter[], at: ModelPlace): Written<Member> {
    if (here.length === 0) {
      return { ok: true, value: absent(key) };
    }
    if (key === 'header' && repeatedHeaders(here.map(({ is }) => is.name)).length > 0) {
      return notYetBuilt(at, 'parameters', 'two of one name');
    }
    const members = here.map((one) => this.#carrier(one.is.name, one));
    const presence = here.some(({ is }) => is.required) ? 'required' : 'optional';
    return mapped(typeOfAll(members, at), (type) => ({ key, presence, type }));
  }

  #carrier(key: string, part: Parameter | Defined<'header'>): Written<Member> {
    const presence = part.is.required ? 'required' : 'optional';
    const type = this.#once<'parameter' | 'header'>(part, () =>
      this.#carried(part.is.carried, placeOf(part)),
    );
    return mapped(type, (written) => ({ key, presence, type: written }));
  }

  #carried(carried: Carried, at: ModelPlace): Written<TypeNode> {
    if (carried.by === 'media') {
      return notYetBuilt(at, 'parameters and headers', 'carried by a media type');
    }
    // How a value is written as text is not in its type.
    const { by: _by, shape, styled: _styled, ...left } = carried;
    nothingElse(left);
    return this.#scope.write(shape, at);
  }

  #body(use: Use<'body'> | undefined, from: ModelPlace): Written<Member> {
    const key = 'requestBody';
    if (use === undefined) {
      return { ok: true, value: absent(key) };
    }
    const body = this.used('body', use, from);
    if (!body.ok) {
      return body;
    }
    const { content, required: needed } = body.value.is;
    const type = this.#once(body.value, () => {
      const at = placeOf(body.value);
      return content.length === 0
        ? notYetBuilt(at, 'request bodies', 'no content')
        : mapped(this.#content(content, at), (written) =>
            typeOfMembers([required('content', written)]),
          );
    });
    const presence = needed ? 'required' : 'optional';
    return mapped(type, (written) => ({ key, presence, type: written }));
  }

  #responses(operation: Defined<'operation'>): Written<TypeNode> {
    const at = placeOf(operation);
    const { responses = [] } = operation.is;
    if (responses.length === 0) {
      return notYetBuilt(at, 'operations', 'no responses');
    }
    const members = responses.map(({ on, response, ...left }) => {
      nothingElse(left);
      const used = this.used('response', response, at);
      return used.ok
        ? mapped(this.#response(used.value), (type) => required(keyOf(on), type))
        : used;
    });
    return typeOfAll(members, at);
  }

  #response(response: Defined<'response'>): Written<TypeNode> {
    return this.#once(response, () => {
      const at = placeOf(response);
      const { content } = response.is;
      return typeOfAll(
        [
          this.#headers(response),
          content.length === 0
            ? { ok: true, value: absent('content') }
            : mapped(this.#content(content, at), (type) => required('content', type)),
        ],
        at,
      );
    });
  }

  #headers(response: Defined<'response'>): Written<Member> {
    const at = placeOf(response);
    const stated = [...response.is.headers].filter(([name]) => !isIgnoredOfResponse(name));
    if (repeatedHeaders(stated.map(([name]) => name)).length > 0) {
      return notYetBuilt(at, 'headers', 'two of one name');
    }
    const members = stated.map(([name, use]) => {
      const used = this.used('header', use, at);
      return used.ok ? this.#carrier(name, used.value) : used;
    });
    return members.length === 0
      ? { ok: true, value: absent('headers') }
      : mapped(typeOfAll(members, at), (type) => required('headers', type));
  }

  #content(content: readonly ContentEntry[], from: ModelPlace): Written<TypeNode> {
    const members = content.map(({ range, media, ...left }) => {
      nothingElse(left);
      const used = this.used('media', media, from);
      return used.ok
        ? mapped(this.#media(used.value), (type) => required(printMediaType(range), type))
        : used;
    });
    return typeOfAll(members, from);
  }

  #media(media: Defined<'media'>): Written<TypeNode> {
    const at = placeOf(media);
    const { whole } = media.is;
    return this.#once(media, () =>
      whole === undefined
        ? notYetBuilt(at, 'content', 'no shape for the whole of it')
        : this.#scope.write(whole, at),
    );
  }
}
