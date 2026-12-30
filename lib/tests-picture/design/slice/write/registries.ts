/**
 * The addresses of what is written of a document: which schema stands under which of its
 * source's names, whatever the format.
 *
 * An operation is addressed by its path's own text and then its method, two keys that are
 * never joined, so one with no name has an address as any other has. The name a source
 * gives an operation is a second address, which leads to the same schemas. A schema or a name with
 * no address is refused: so is an operation that is at no path, as a webhook's is.
 */

import type { Carried, ContentEntry, Use } from '../../boundary.js';
import type { DefinitionId, Shape } from '../../model.js';
import type { Alias } from '../../types/alias.js';
import { nothingElse } from '../../nothing-else.js';
import { resolvedIn } from '../../shapes.js';
import { definitionAt, isPart } from '../../root.js';
import type { Defined, Filed, Kind, Reused, Root } from '../../root.js';
import { printMediaType } from '../grammar/media-type.js';
import { printMethod } from '../grammar/method.js';
import { printTemplate } from '../grammar/path-template.js';
import { printStatus } from '../grammar/status.js';
import {
  isIgnoredOfResponse,
  isIgnoredParameter,
  isSameParameter,
  repeatedHeaders,
} from '../headers.js';
import { FILED, refusedOfAny } from './documents.js';
import { refusedFacts } from './facts.js';
import type { FatesByKind } from './facts.js';
import { THE_DOCUMENT, allOf, joined, mapped, notYetBuilt } from './refusal.js';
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
  /** What stands for a thing at a second address. The first is already written, and is given. */
  readonly again: (value: T, first: Address) => T;
}

/** The keys that lead to something, the name of its registry first. */
type Address = readonly [registry: string, ...keys: readonly string[]];

/** The registries that hold the schemas of operations. */
const OF_OPERATIONS = ['parameters', 'bodies', 'responses', 'headers'] as const;

/** An operation where it stands: at a path, by a method. */
interface Placed {
  readonly path: string;
  readonly method: string;
  readonly item: Defined<'path-item'>;
  readonly operation: Defined<'operation'>;
}

/** A path's own text, and each operation at it. */
interface PlacedPath {
  readonly path: string;
  readonly operations: readonly Placed[];
}

/** An operation where it stands, and what is written of it for each registry. */
interface WrittenPlace<T> {
  readonly placed: Placed;
  readonly schemas: Readonly<Record<(typeof OF_OPERATIONS)[number], T>>;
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

/** The names a document files a thing under. An anchor and an identifier are no such name. */
function filedNames(aliases: readonly Alias[]): readonly string[] {
  return aliases.flatMap((one) => {
    if (one.kind !== 'component') {
      return [];
    }
    const { kind: _kind, name, in: _in, ...left } = one;
    nothingElse(left);
    return [name];
  });
}

/** Every name of a schema the document names, its own first. */
function schemaNames({ id, aliases }: Defined<'shape'>): readonly string[] {
  const [step, ...rest] = id.place;
  if (step?.step !== 'named' || rest.length > 0) {
    return filedNames(aliases);
  }
  const { step: _step, name, ...left } = step;
  nothingElse(left);
  return [...new Set([name, ...filedNames(aliases)])];
}

function operationNames({ is }: Defined<'operation'>): readonly string[] {
  return is.name === undefined ? [] : [is.name];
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

/** These, unless two have one key and one of them would be unreachable. */
function distinct<T>(
  all: Written<readonly T[]>,
  keyOf: (one: T) => string,
  at: ModelPlace,
): Written<readonly T[]> {
  return all.ok && new Set(all.value.map(keyOf)).size < all.value.length
    ? notYetBuilt(at, 'addresses', 'two things of one address')
    : all;
}

/** The refusal of an operation at no path, or of one whose names would lead to several. */
function misplaced(
  operation: Defined<'operation'>,
  placed: readonly Placed[],
): readonly Written<never>[] {
  const places = placed.filter((one) => one.operation === operation).length;
  if (places === 1 || (places > 1 && operationNames(operation).length === 0)) {
    return [];
  }
  const why = places === 0 ? 'an operation at no path' : 'one name of an operation at two places';
  return [notYetBuilt(placeOf(operation), 'addresses', why)];
}

/** The refusal of each name that is an anchor or an identifier, which no registry says. */
function misnamedByOthers(definitions: readonly Defined<'shape'>[]): Written<never>[] {
  return definitions
    .filter(({ aliases }) => aliases.some(({ kind }) => kind !== 'component'))
    .map((one) => notYetBuilt(placeOf(one), 'addresses', 'an anchor or an identifier'));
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
    const paths = this.#paths();
    const placed = paths.ok ? paths.value.flatMap(({ operations }) => operations) : undefined;
    const components = this.#components();
    const written = allOf((placed ?? []).map((one) => this.#schemas(one)));
    const refused = allOf(this.#unaddressed(placed));
    const registries = joined(
      refused,
      joined(components, joined(paths, written, this.#byPlace), (first, rest) => [
        ['components', first] as const,
        ...rest,
      ]),
      (_, all) => all,
    );
    // Asked last: a part is used only once what uses it has been written.
    return registries.ok ? mapped(allOf(this.#unused()), () => registries.value) : registries;
  }

  /** Every path with the operations at it, in the order of the document. */
  #paths(): Written<readonly PlacedPath[]> {
    const { entry } = this.#root;
    const paths = entry.entry === 'api' ? (entry.api.paths ?? []) : [];
    const placed = allOf(
      paths.map((stated): Written<PlacedPath> => {
        const { path, item: use, ...left } = stated;
        nothingElse(left);
        const template = printTemplate(path);
        const item = this.#found('path-item', use, THE_DOCUMENT);
        if (!item.ok) {
          return item;
        }
        const operations = item.value.is.operations.map(({ method, operation, ...others }) => {
          nothingElse(others);
          return mapped(
            this.#found('operation', operation, placeOf(item.value)),
            (found): Placed => ({
              path: template,
              method: printMethod(method),
              item: item.value,
              operation: found,
            }),
          );
        });
        return mapped(
          distinct(allOf(operations), ({ method }) => method, placeOf(item.value)),
          (all) => ({ path: template, operations: all }),
        );
      }),
    );
    return distinct(placed, ({ path }) => path, THE_DOCUMENT);
  }

  #schemas(placed: Placed): Written<WrittenPlace<T>> {
    const { operation, item } = placed;
    return joined(
      joined(this.#parameters(operation, item), this.#bodies(operation), (parameters, bodies) => ({
        parameters,
        bodies,
      })),
      joined(
        this.#byStatus(operation, (one) => this.#contents(one.is.content, placeOf(one))),
        this.#byStatus(operation, (one) => this.#headers(one)),
        (responses, headers) => ({ responses, headers }),
      ),
      (sent, given) => ({ placed, schemas: { ...sent, ...given } }),
    );
  }

  /** The registries of operations: each by path and method, and then all of them by name. */
  readonly #byPlace = (
    paths: readonly PlacedPath[],
    written: readonly WrittenPlace<T>[],
  ): readonly Entry<T>[] => {
    const { registry, again } = this.#format;
    const first = OF_OPERATIONS.map((name): Entry<T> => [
      name,
      registry(
        paths.map(({ path }) => [
          path,
          registry(
            written
              .filter(({ placed }) => placed.path === path)
              .map(({ placed, schemas }) => [placed.method, schemas[name]]),
          ),
        ]),
      ),
    ]);
    const second = written.flatMap(({ placed: { path, method, operation }, schemas }) =>
      operationNames(operation).map((name): Entry<T> => [
        name,
        registry(OF_OPERATIONS.map((of) => [of, again(schemas[of], [of, path, method])])),
      ]),
    );
    return [...first, ['operations', registry(second)]];
  };

  /** Every schema the document names, under each of its names. */
  #components(): Written<T> {
    const entries = this.#root.definitions.shape.map((definition) =>
      mapped(this.#format.component(definition), (value): readonly Entry<T>[] => {
        const names = schemaNames(definition);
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

  #parameters(operation: Defined<'operation'>, item: Defined<'path-item'>): Written<T> {
    const at = placeOf(operation);
    const parameters = this.#parametersOf(operation, item);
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
  #parametersOf(
    operation: Defined<'operation'>,
    item: Defined<'path-item'>,
  ): Written<readonly Defined<'parameter'>[]> {
    const held = (holder: { readonly id: DefinitionId }, uses: readonly Use<'parameter'>[]) =>
      allOf(uses.map((use) => this.#part('parameter', use, placeOf(holder))));
    return joined(
      held(operation, operation.is.parameters),
      held(item, item.is.parameters),
      (own, shared) => [
        ...own,
        ...shared.filter(({ is }) => !own.some((one) => isSameParameter(one.is, is))),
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

  #contents(content: readonly ContentEntry[], at: ModelPlace): Written<T> {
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
    readonly is: { readonly carried: Carried };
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

  #content(use: Use<'media'>, from: ModelPlace): Written<T> {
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

  #found<K extends Kind>(kind: K, use: Use<K>, from: ModelPlace): Written<Defined<K>> {
    // Words given at a use, in place of the part's own, are not in a schema.
    const { edge, instead: _instead, ...unused } = use;
    const { kind: _kind, target, ...left } = edge;
    nothingElse(unused);
    nothingElse(left);
    const to = resolvedIn(target);
    const found: Defined<K> | Reused<K> | undefined = to && definitionAt(this.#root, kind, to);
    if (found === undefined) {
      return notYetBuilt(from, 'references', 'the document does not hold the target');
    }
    return isPart(found) ? { ok: true, value: found } : notYetBuilt(from, 'a use of a part', FILED);
  }

  #part<K extends (typeof HOLDERS)[number]>(
    kind: K,
    use: Use<K>,
    at: ModelPlace,
  ): Written<Defined<K>> {
    const found = this.#found(kind, use, at);
    if (!found.ok) {
      return found;
    }
    const { value: part } = found;
    this.#used.add(part);
    return mapped(allOf(refusedFacts(kind, part.is, PARTS[kind], placeOf(part))), () => part);
  }

  /**
   * What has no address however the rest is written. Where the paths were not all found, it
   * is not known which operations are at none.
   */
  #unaddressed(placed: readonly Placed[] | undefined): Written<never>[] {
    const { definitions, entry } = this.#root;
    const shape = entry.entry === 'shape' ? [{ id: entry.at }] : [];
    return [
      ...refusedOfAny(this.#root),
      ...shape.map((one) => notYetBuilt(placeOf(one), 'addresses', 'a document of one shape')),
      ...misnamed(definitions.shape, schemaNames),
      ...misnamed(
        definitions.operation.filter((one) => operationNames(one).length > 0),
        operationNames,
      ),
      ...(placed === undefined
        ? []
        : definitions.operation.flatMap((one) => misplaced(one, placed))),
      ...definitions['path-item'].flatMap((one) =>
        refusedFacts('path-item', one.is, PARTS['path-item'], placeOf(one)),
      ),
      ...definitions.operation.flatMap((one) =>
        refusedFacts('operation', one.is, PARTS.operation, placeOf(one)),
      ),
      ...misnamedByOthers(definitions.shape),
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

  #holders(): readonly Filed<(typeof HOLDERS)[number]>[] {
    return HOLDERS.flatMap(
      (kind): readonly Filed<(typeof HOLDERS)[number]>[] => this.#root.definitions[kind],
    );
  }
}
