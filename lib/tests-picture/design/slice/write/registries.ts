/**
 * The addresses of what is written of a document: which schema stands under which of its
 * source's names, whatever the format.
 *
 * Every schema of a part an operation uses has an address, and every name a source gave
 * one is an address of it. A schema or a name with no address is refused.
 */

import type { DefinitionId, Shape } from '../../model.js';
import { nothingElse } from '../../nothing-else.js';
import { resolvedIn } from '../../shapes.js';
import { definitionAt } from '../../root.js';
import type { Defined, Kind, Root, RootCarried, RootContent, UseOf } from '../../root.js';
import { printMediaType } from '../grammar/media-type.js';
import { printStatus } from '../grammar/status.js';
import {
  isIgnoredOfResponse,
  isIgnoredParameter,
  isSameParameter,
  repeatedHeaders,
} from '../headers.js';
import { refusedDocuments } from './documents.js';
import { refusedFacts } from './facts.js';
import type { FatesByKind } from './facts.js';
import { allOf, joined, mapped, notYetBuilt } from './refusal.js';
import type { ModelPlace, Written } from './refusal.js';

type Entry<T> = readonly [string, T];

/** What a format says of its schemas, and of the registries they stand in. */
export interface Format<T> {
  /** A schema the document names, as it is found by its own address. */
  readonly component: (definition: Defined<'shape'>) => Written<T>;
  readonly write: (shape: Shape, at: ModelPlace) => Written<T>;
  readonly registry: (entries: readonly Entry<T>[]) => T;
  /** What stands for one thing that is found at several addresses. */
  readonly share: (value: T) => T;
}

/** The kinds of part that hold a schema. */
const HOLDERS = ['parameter', 'body', 'response', 'header', 'media'] as const;

type Opened = 'path-item' | 'operation' | (typeof HOLDERS)[number];

const CARRIER = {
  description: 'left out',
  required: 'left out',
  deprecated: 'left out',
  carried: 'written',
  example: 'left out',
  examples: 'left out',
  extensions: 'left out',
} as const;

/** What is left out holds no schema: the module of types or of endpoints says it. */
const PARTS: FatesByKind<Opened> = {
  'path-item': {
    from: 'not yet built',
    summary: 'left out',
    description: 'left out',
    servers: 'left out',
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
    // A callback's operations are definitions as any other, and are written as they are.
    callbacks: 'left out',
    deprecated: 'left out',
    security: 'left out',
    servers: 'left out',
    extensions: 'left out',
  },
  parameter: { ...CARRIER, name: 'written', location: 'written', mayBeEmpty: 'left out' },
  header: CARRIER,
  body: {
    description: 'left out',
    required: 'left out',
    content: 'written',
    extensions: 'left out',
  },
  media: {
    whole: 'written',
    each: 'not yet built',
    // A header an encoding uses is a part that no operation uses, and is refused as that.
    encodings: 'left out',
    example: 'left out',
    examples: 'left out',
    extensions: 'left out',
  },
  response: {
    summary: 'left out',
    description: 'left out',
    headers: 'written',
    content: 'written',
    follows: 'left out',
    extensions: 'left out',
  },
};

function placeOf({ id }: { readonly id: DefinitionId }): ModelPlace {
  return { definition: id, steps: [] };
}

function under<T>(key: string, value: Written<T>): Written<Entry<T>> {
  return mapped(value, (written) => [key, written]);
}

/** Every name of a schema the document names, its own first. */
function schemaNames({ id, aliases }: Defined<'shape'>): readonly string[] {
  const [step, ...rest] = id.place;
  if (step?.step !== 'named' || rest.length > 0) {
    return aliases;
  }
  const { step: _step, name, ...left } = step;
  nothingElse(left);
  return [...new Set([name, ...aliases])];
}

function operationNames({ is, aliases }: Defined<'operation'>): readonly string[] {
  return is.name === undefined ? aliases : [...new Set([is.name, ...aliases])];
}

/** The refusal of each definition that has no name, or a name of one before it. */
function misnamed<K extends Kind>(
  definitions: readonly Defined<K>[],
  namesOf: (definition: Defined<K>) => readonly string[],
): Written<never>[] {
  const taken = new Set<string>();
  return definitions.flatMap((definition) => {
    const names = namesOf(definition);
    const again = names.some((name) => taken.has(name));
    names.forEach((name) => taken.add(name));
    if (names.length > 0 && !again) {
      return [];
    }
    const why = again ? 'two definitions of one name' : 'a definition with no name';
    return [notYetBuilt(placeOf(definition), 'addresses', why)];
  });
}

export class RegistryWriter<T> {
  readonly #root: Root;
  readonly #format: Format<T>;
  /** The parts something uses, so that one nothing uses is found. */
  readonly #used = new Set<object>();

  constructor(root: Root, format: Format<T>) {
    this.#root = root;
    this.#format = format;
  }

  /** Every registry by its name, or every refusal. */
  write(): Written<readonly Entry<T>[]> {
    const { shape, operation } = this.#root.definitions;
    const ofOperations = (write: (one: Defined<'operation'>) => Written<T>) =>
      this.#registry(operation, operationNames, write);
    const ofResponses = (write: (one: Defined<'response'>) => Written<T>) =>
      ofOperations((one) => this.#byStatus(one, write));
    const registries = allOf([
      ...this.#unaddressed(),
      under('components', this.#registry(shape, schemaNames, this.#format.component)),
      under(
        'parameters',
        ofOperations((one) => this.#parameters(one)),
      ),
      under(
        'bodies',
        ofOperations((one) => this.#bodies(one)),
      ),
      under(
        'responses',
        ofResponses((one) => this.#contents(one.is.content, placeOf(one))),
      ),
      under(
        'headers',
        ofResponses((one) => this.#headers(one)),
      ),
    ]);
    // Asked last: a part is used only once what uses it has been written.
    return registries.ok ? mapped(allOf(this.#unused()), () => registries.value) : registries;
  }

  /** What is written of each definition, under each of its names. */
  #registry<K extends Kind>(
    definitions: readonly Defined<K>[],
    namesOf: (definition: Defined<K>) => readonly string[],
    write: (definition: Defined<K>) => Written<T>,
  ): Written<T> {
    const entries = definitions.map((definition) =>
      mapped(write(definition), (value): readonly Entry<T>[] => {
        const names = namesOf(definition);
        const one = names.length > 1 ? this.#format.share(value) : value;
        return names.map((name) => [name, one]);
      }),
    );
    return mapped(allOf(entries), (all) => this.#format.registry(all.flat()));
  }

  /** A registry of these entries. Two of one name would leave one of them unreachable. */
  #entries(entries: readonly Written<Entry<T>>[], at: ModelPlace): Written<T> {
    const written = allOf(entries);
    return written.ok && new Map(written.value).size < written.value.length
      ? notYetBuilt(at, 'addresses', 'two schemas of one name')
      : mapped(written, this.#format.registry);
  }

  /** As `#entries`, of headers: two names that differ only in case are one. */
  #byHeader(entries: readonly Written<Entry<T>>[], at: ModelPlace): Written<T> {
    const names = entries.flatMap((one) => (one.ok ? [one.value[0]] : []));
    return repeatedHeaders(names).length > 0
      ? notYetBuilt(at, 'addresses', 'two schemas of one name')
      : this.#entries(entries, at);
  }

  #parameters(operation: Defined<'operation'>): Written<T> {
    const at = placeOf(operation);
    const parameters = this.#parametersOf(operation);
    if (!parameters.ok) {
      return parameters;
    }
    const stated = parameters.value.filter(({ is }) => !isIgnoredParameter(is));
    const locations = new Set(stated.map(({ is }) => is.location));
    const entries = [...locations].map((location) => {
      const here = stated.filter(({ is }) => is.location === location);
      const schemas = here.map((one) => under(one.is.name, this.#carried(one)));
      const written =
        location === 'header' ? this.#byHeader(schemas, at) : this.#entries(schemas, at);
      return under(location, written);
    });
    return this.#entries(entries, at);
  }

  /** An operation's own parameters, and those of its path that it does not replace. */
  #parametersOf(operation: Defined<'operation'>): Written<readonly Defined<'parameter'>[]> {
    const held = (holder: { readonly id: DefinitionId }, uses: readonly UseOf<'parameter'>[]) =>
      allOf(uses.map((use) => this.#part('parameter', use, placeOf(holder))));
    const paths = this.#root.definitions['path-item'].filter(({ is }) =>
      is.operations.some((one) => this.#target('operation', one.operation) === operation),
    );
    return joined(
      held(operation, operation.is.parameters),
      allOf(paths.map((path) => held(path, path.is.parameters))),
      (own, shared) => [
        ...own,
        ...[...new Set(shared.flat())].filter(
          ({ is }) => !own.some((one) => isSameParameter(one.is, is)),
        ),
      ],
    );
  }

  #bodies(operation: Defined<'operation'>): Written<T> {
    const { body } = operation.is;
    if (body === undefined) {
      return { ok: true, value: this.#format.registry([]) };
    }
    const part = this.#part('body', body, placeOf(operation));
    return part.ok ? this.#contents(part.value.is.content, placeOf(part.value)) : part;
  }

  #byStatus(
    operation: Defined<'operation'>,
    write: (response: Defined<'response'>) => Written<T>,
  ): Written<T> {
    const at = placeOf(operation);
    const entries = (operation.is.responses ?? []).map(({ on, response, ...left }) => {
      nothingElse(left);
      const part = this.#part('response', response, at);
      return under(printStatus(on), part.ok ? write(part.value) : part);
    });
    return this.#entries(entries, at);
  }

  #headers(response: Defined<'response'>): Written<T> {
    const at = placeOf(response);
    const entries = [...response.is.headers].flatMap(([name, use]) => {
      const part = this.#part('header', use, at);
      return isIgnoredOfResponse(name)
        ? []
        : [under(name, part.ok ? this.#carried(part.value) : part)];
    });
    return this.#byHeader(entries, at);
  }

  #contents(content: readonly RootContent[], at: ModelPlace): Written<T> {
    return this.#entries(
      content.map(({ range, media, ...left }) => {
        nothingElse(left);
        return under(printMediaType(range), this.#content(media, at));
      }),
      at,
    );
  }

  #carried(part: {
    readonly id: DefinitionId;
    readonly is: { readonly carried: RootCarried };
  }): Written<T> {
    const { carried } = part.is;
    if (carried.by === 'shape') {
      // How a value is written as text is not in its schema.
      const { by: _by, shape, styled: _styled, ...left } = carried;
      nothingElse(left);
      return this.#format.write(shape, placeOf(part));
    }
    const { by: _by, range: _range, media, ...left } = carried;
    nothingElse(left);
    return this.#content(media, placeOf(part));
  }

  #content(use: UseOf<'media'>, from: ModelPlace): Written<T> {
    const part = this.#part('media', use, from);
    if (!part.ok) {
      return part;
    }
    const at = placeOf(part.value);
    const { whole } = part.value.is;
    return whole === undefined
      ? notYetBuilt(at, 'addresses', 'content with no one shape for the whole of it')
      : this.#format.write(whole, at);
  }

  #target<K extends Kind>(kind: K, use: UseOf<K>): Defined<K> | undefined {
    // Words given at a use, in place of the part's own, are not in a schema.
    const { edge, instead: _instead, ...unused } = use;
    const { kind: _kind, target, ...left } = edge;
    nothingElse(unused);
    nothingElse(left);
    const to = resolvedIn(target);
    return to && definitionAt(this.#root, kind, to);
  }

  #part<K extends Opened>(kind: K, use: UseOf<K>, at: ModelPlace): Written<Defined<K>> {
    const part = this.#target(kind, use);
    if (part === undefined) {
      return notYetBuilt(at, 'references', 'the document does not hold the target');
    }
    this.#used.add(part);
    return mapped(allOf(refusedFacts(kind, part.is, PARTS[kind], placeOf(part))), () => part);
  }

  /** What has no address however the rest is written. */
  #unaddressed(): Written<never>[] {
    const { definitions, entry } = this.#root;
    const shape = entry.entry === 'shape' ? [{ id: entry.at }] : [];
    return [
      ...refusedDocuments(this.#root),
      ...shape.map((one) => notYetBuilt(placeOf(one), 'addresses', 'a document of one shape')),
      ...misnamed(definitions.shape, schemaNames),
      ...misnamed(definitions.operation, operationNames),
      ...definitions['path-item'].flatMap((one) =>
        refusedFacts('path-item', one.is, PARTS['path-item'], placeOf(one)),
      ),
      ...definitions.operation.flatMap((one) =>
        refusedFacts('operation', one.is, PARTS.operation, placeOf(one)),
      ),
      ...this.#holders()
        .filter(({ aliases }) => aliases.length > 0)
        .map((one) => notYetBuilt(placeOf(one), 'addresses', 'the other names of a part')),
    ];
  }

  #unused(): Written<never>[] {
    return this.#holders()
      .filter((part) => !this.#used.has(part))
      .map((one) => notYetBuilt(placeOf(one), 'addresses', 'a part that no operation uses'));
  }

  #holders(): readonly Defined<(typeof HOLDERS)[number]>[] {
    return HOLDERS.flatMap(
      (kind): readonly Defined<(typeof HOLDERS)[number]>[] => this.#root.definitions[kind],
    );
  }
}
