/**
 * Finds each value of the boundary half that has no meaning and that its type cannot refuse.
 *
 * `root.ts` gives it what a document defines and what is said of its APIs, and it needs to know
 * nothing more of one.
 */

import { isDeepStrictEqual } from 'node:util';

import type {
  Api,
  Body,
  Media,
  Operation,
  Parameter,
  PathItem,
  Response,
  Server,
  Use,
} from './boundary.js';
import { partsOf, reachedBy } from './filed.js';
import type { DefinitionId, EdgeTo, ParameterLocation, Step } from './model.js';
import { holdsRuntime, readRuntime } from './slice/grammar/runtime.js';
import { isSameParameter } from './slice/headers.js';
import { schemeName } from './slice/grammar/scheme-name.js';
import type { PartFault } from './part-fault.js';
import type { Defined, Definitions } from './types/filed.js';
import type { PartKind } from './types/kind.js';
import type { Passed, Runtime } from './types/runtime.js';

/** The parts a document defines, a list for each kind, with no use of one. */
type Parts = { readonly [K in PartKind]: readonly Defined<K>[] };

type Placed = Extract<PartFault, { readonly steps: unknown }>;
type Style = Extract<Parameter['carried'], { readonly by: 'shape' }>['styled']['style'];
type Encodings = NonNullable<Media['encodings']>;
type Encoding = NonNullable<Extract<Encodings, { readonly by: 'position' }>['after']>;

/** The styles each place has. The whole query is written as its media type says. */
const STYLES: Readonly<Record<Exclude<ParameterLocation, 'whole-query'>, readonly Style[]>> = {
  path: ['matrix', 'label', 'simple'],
  query: ['form', 'spaceDelimited', 'pipeDelimited', 'deepObject'],
  header: ['simple'],
  cookie: ['form', 'cookie'],
};

function fault(
  says: Placed['fault'],
  kind: Placed['kind'],
  id: DefinitionId,
  ...steps: readonly Step[]
): Placed {
  return { fault: says, kind, id, steps };
}

/** What is in a list more than once, each said once. */
function repeated<T>(list: readonly T[]): readonly T[] {
  return list.filter(
    (one, index) =>
      list.slice(0, index).filter((other) => isDeepStrictEqual(one, other)).length === 1,
  );
}

function partsIn(filed: Definitions): Parts {
  return {
    ...filed,
    parameter: partsOf<'parameter'>(filed.parameter),
    header: partsOf<'header'>(filed.header),
    body: partsOf<'body'>(filed.body),
    response: partsOf<'response'>(filed.response),
    example: partsOf<'example'>(filed.example),
    follow: partsOf<'follow'>(filed.follow),
    scheme: partsOf<'scheme'>(filed.scheme),
  };
}

/** A definition, and those it leads to one after another, each once. */
function chainOf<K extends PartKind>(
  definitions: Definitions,
  from: Defined<K>,
  next: (is: Defined<K>['is']) => EdgeTo<K> | undefined,
): { readonly chain: readonly Defined<K>[]; readonly returns: boolean } {
  const chain = new Set<Defined<K>>();
  let at: Defined<K> | undefined = from;
  while (at !== undefined && !chain.has(at)) {
    chain.add(at);
    const edge = next(at.is);
    at = edge && reachedBy({ definitions }, { edge })?.part;
  }
  return { chain: [...chain], returns: at === from };
}

function operationNames({ operation }: Parts): readonly PartFault[] {
  const names = new Set<string>();
  return operation.flatMap(({ id, is: { name } }): readonly PartFault[] => {
    if (name === undefined) {
      return [];
    }
    const again = names.has(name);
    names.add(name);
    return again ? [{ fault: 'name of another operation', id, name }] : [];
  });
}

function faultsOfParameter({ id, is }: Defined<'parameter'>): readonly PartFault[] {
  const { location, carried, required, mayBeEmpty } = is;
  const found: Placed['fault'][] = [];
  if (carried.by === 'shape' && location === 'whole-query') {
    found.push('whole query by style');
  }
  if (
    carried.by === 'shape' &&
    location !== 'whole-query' &&
    !STYLES[location].includes(carried.styled.style)
  ) {
    found.push('style of another place');
  }
  if (location === 'path' && !required) {
    found.push('not required in a path');
  }
  if (location !== 'query' && mayBeEmpty) {
    found.push('empty outside the query');
  }
  return found.map((one) => fault(one, 'parameter', id));
}

function stylesOfHeaders({ header }: Parts): readonly PartFault[] {
  return header
    .filter(
      ({ is: { carried } }) =>
        carried.by === 'shape' && !STYLES.header.includes(carried.styled.style),
    )
    .map(({ id }) => fault('style of another place', 'header', id));
}

/** Each encoding among some, and within each of them, with the steps that lead to it. */
export function encodingsIn(
  encodings: Encodings | undefined,
): readonly { readonly one: Encoding; readonly steps: readonly Step[] }[] {
  return placedIn(encodings).flatMap(([step, one]) => {
    const steps: readonly Step[] = [{ step: 'encoding' }, step];
    const within = encodingsIn(one.within).map((inner) => ({
      one: inner.one,
      steps: [...steps, ...inner.steps],
    }));
    return [{ one, steps }, ...within];
  });
}

function placedIn(encodings: Encodings | undefined): readonly (readonly [Step, Encoding])[] {
  if (encodings === undefined) {
    return [];
  }
  if (encodings.by === 'name') {
    return [...encodings.names].map(([name, one]) => [{ step: 'field', name }, one]);
  }
  const { positions, after } = encodings;
  return [
    ...positions.map((one, index) => [{ step: 'position', index }, one] as const),
    ...(after === undefined ? [] : [[{ step: 'after' }, after] as const]),
  ];
}

/** The parts of a form that are written in a style no parameter of a query has. */
function stylesOfEncodings({ media }: Parts): readonly PartFault[] {
  return media.flatMap(({ id, is }) =>
    encodingsIn(is.encodings)
      .filter(({ one: { styled } }) => styled && !STYLES.query.includes(styled.style))
      .map(({ steps }) => fault('style of another place', 'media', id, ...steps)),
  );
}

/** Whether some parameters hold the whole query, and something else of the query too. */
function isQueryTwice(definitions: Definitions, uses: readonly Use<'parameter'>[]): boolean {
  const locations = uses.map((use) => reachedBy({ definitions }, use)?.is.location);
  const ofQuery = locations.filter((one) => one === 'query' || one === 'whole-query');
  return ofQuery.includes('whole-query') && ofQuery.length > 1;
}

/** The operations that a path's parameters and their own give the query to twice. */
function queriesByPath(
  definitions: Definitions,
  item: Defined<'path-item'>,
): readonly Defined<'operation'>[] {
  const { chain } = chainOf(definitions, item, ({ from }) => from);
  const shared = chain.find(({ is }) => is.parameters.length > 0)?.is.parameters ?? [];
  return chain
    .flatMap(({ is }) => is.operations)
    .flatMap(({ operation }) => reachedBy({ definitions }, operation)?.part ?? [])
    .filter(({ is }) => isQueryTwice(definitions, [...shared, ...is.parameters]));
}

function queriesTwice(parts: Definitions): readonly PartFault[] {
  const items = parts['path-item'].filter(({ is }) => isQueryTwice(parts, is.parameters));
  const others = parts['path-item'].filter((item) => !items.includes(item));
  const byPath = new Set(others.flatMap((item) => queriesByPath(parts, item)));
  const operations = parts.operation.filter(
    (one) => byPath.has(one) || isQueryTwice(parts, one.is.parameters),
  );
  const says = 'query beside the whole query';
  return [
    ...items.map(({ id }) => fault(says, 'path-item', id)),
    ...operations.map(({ id }) => fault(says, 'operation', id)),
  ];
}

function contentTwice(
  kind: 'body' | 'response',
  id: DefinitionId,
  { content }: Body | Response,
): readonly PartFault[] {
  return repeated(content.map(({ range }) => range)).map((range) =>
    fault('one media type twice', kind, id, { step: 'media', range }),
  );
}

function statusesTwice(id: DefinitionId, { responses }: Operation): readonly PartFault[] {
  return repeated((responses ?? []).map(({ on }) => on)).map((on) =>
    fault('one status twice', 'operation', id, { step: 'response', on }),
  );
}

function methodsTwice(id: DefinitionId, { operations }: PathItem): readonly PartFault[] {
  return repeated(operations.map(({ method }) => method)).map((method) =>
    fault('one method twice', 'path-item', id, { step: 'method', method }),
  );
}

/** The parameters that one list holds more than once, each said once. */
function parametersTwice(
  filed: Definitions,
  kind: 'operation' | 'path-item',
  { id, is }: Defined<'operation'> | Defined<'path-item'>,
): readonly PartFault[] {
  const list = is.parameters.flatMap((use) => reachedBy({ definitions: filed }, use)?.is ?? []);
  return list
    .filter(
      (one, index) =>
        list.slice(0, index).filter((other) => isSameParameter(one, other)).length === 1,
    )
    .map(({ name, location }) =>
      fault('one parameter twice', kind, id, { step: 'parameter', name, location }),
    );
}

function keysTwice(filed: Definitions, parts: Parts): readonly PartFault[] {
  return [
    ...parts.operation.flatMap((one) => parametersTwice(filed, 'operation', one)),
    ...parts['path-item'].flatMap((one) => parametersTwice(filed, 'path-item', one)),
    ...parts.body.flatMap(({ id, is }) => contentTwice('body', id, is)),
    ...parts.response.flatMap(({ id, is }) => contentTwice('response', id, is)),
    ...parts.operation.flatMap(({ id, is }) => statusesTwice(id, is)),
    ...parts['path-item'].flatMap(({ id, is }) => methodsTwice(id, is)),
  ];
}

function tagsUnderThemselves(definitions: Definitions): readonly PartFault[] {
  return definitions.tag
    .filter((tag) => chainOf(definitions, tag, ({ parent }) => parent).returns)
    .map(({ id }) => fault('its own parent', 'tag', id));
}

/** Every server that is stated, of an API, of a path, of an operation and of a link. */
export function serversOf(parts: Definitions, apis: readonly Api[]): readonly Server[] {
  return [
    ...apis.flatMap(({ servers }) => servers),
    ...parts['path-item'].flatMap(({ is }) => is.servers ?? []),
    ...parts.operation.flatMap(({ is }) => is.servers ?? []),
    ...partsOf<'follow'>(parts.follow).flatMap(({ is }) => is.server ?? []),
  ];
}

function faultsOfServer({ address, variables }: Server): readonly PartFault[] {
  const notAllowed = [...variables].filter(
    ([, { default: usual, allowed }]) => allowed?.includes(usual) === false,
  );
  const named = address.flatMap((one) => (one.part === 'variable' ? [one.name] : []));
  const unsaid = [...new Set(named)].filter((name) => !variables.has(name));
  return [
    ...notAllowed.map(([variable]) => ({
      fault: 'server default not allowed' as const,
      address,
      variable,
    })),
    ...unsaid.map((variable) => ({
      fault: 'server variable not described' as const,
      address,
      variable,
    })),
  ];
}

/** Whether text alone is read at run time: as an expression, or for one in braces in it. */
function isReading(text: string): boolean {
  return readRuntime(text) !== undefined || holdsRuntime(text);
}

/** What is wrong with text that has readings in it. */
function faultsOfText(parts: readonly (string | Runtime)[]): readonly Placed['fault'][] {
  const pieces = parts.filter((part) => typeof part === 'string');
  const held =
    parts.length === 1 ? pieces.some((one) => isReading(one)) : pieces.some(holdsRuntime);
  const apart = parts.every(
    (part, index) => typeof part !== 'string' || typeof parts[index + 1] !== 'string',
  );
  const whole = apart && parts.length > 0 && !pieces.includes('');
  return [
    ...(held ? (['a reading held as text'] as const) : []),
    ...(whole ? [] : (['text in pieces'] as const)),
  ];
}

function faultsOfPassed(passed: Passed): readonly Placed['fault'][] {
  switch (passed.passed) {
    case 'constant':
      return passed.value.kind === 'string' && isReading(passed.value.value)
        ? ['a reading held as text']
        : [];
    case 'text':
      return faultsOfText(passed.parts);
    case 'runtime':
      return [];
  }
}

function faultsOfReadings({ follow, callback }: Parts): readonly PartFault[] {
  return [
    ...follow.flatMap(({ id, is: { parameters, body } }) => [
      ...parameters.flatMap(({ name, value }) =>
        faultsOfPassed(value).map((says) => fault(says, 'follow', id, { step: 'field', name })),
      ),
      ...(body === undefined ? [] : faultsOfPassed(body)).map((says) =>
        fault(says, 'follow', id, { step: 'body' }),
      ),
    ]),
    ...callback.flatMap(({ id, is }) =>
      is.calls.flatMap(({ to }, index) =>
        faultsOfText(to).map((says) => fault(says, 'callback', id, { step: 'call', index })),
      ),
    ),
  ];
}

/** Whether the last step to a tag or a parameter gives it a name, or a location, that it has not. */
function isNamedOtherwise(
  { place }: DefinitionId,
  { name, location }: { readonly name: string; readonly location?: ParameterLocation },
): boolean {
  const last = place.at(-1);
  if (last?.step === 'parameter') {
    return last.name !== name || last.location !== location;
  }
  // A parameter filed as a part is filed under a name of its own, which is not the parameter's.
  return last?.step === 'part' && last.kind === 'tag' && last.name !== name;
}

function namesOfOtherPlaces({ tag, parameter }: Parts): readonly PartFault[] {
  const says = 'another name than its place gives';
  return [
    ...tag.filter(({ id, is }) => isNamedOtherwise(id, is)).map(({ id }) => fault(says, 'tag', id)),
    ...parameter
      .filter(({ id, is }) => isNamedOtherwise(id, is))
      .map(({ id }) => fault(says, 'parameter', id)),
  ];
}

function schemesByOtherNames({ scheme }: Parts): readonly PartFault[] {
  return scheme
    .filter(({ is: { by } }) => by.scheme === 'http' && schemeName(by.name) !== by.name)
    .map(({ id }) => fault('scheme by another name', 'scheme', id));
}

/** Every value without meaning in the parts of a document, and in what is said of its APIs. */
export function boundaryFaultsIn(filed: Definitions, apis: readonly Api[]): readonly PartFault[] {
  const parts = partsIn(filed);
  return [
    ...operationNames(parts),
    ...parts.parameter.flatMap(faultsOfParameter),
    ...stylesOfHeaders(parts),
    ...stylesOfEncodings(parts),
    ...queriesTwice(filed),
    ...keysTwice(filed, parts),
    ...tagsUnderThemselves(filed),
    ...serversOf(filed, apis).flatMap(faultsOfServer),
    ...faultsOfReadings(parts),
    ...schemesByOtherNames(parts),
    ...namesOfOtherPlaces(parts),
  ];
}
