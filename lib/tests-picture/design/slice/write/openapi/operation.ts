/**
 * Writes what stands at a path of an OpenAPI document: its operations, with their
 * parameters, bodies and responses. Each part is written where it stands.
 */

import type { JsonValue } from '../../../../refusals/judge.js';
import type { DefinitionId, Method, Step } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { resolvedIn } from '../../../shapes.js';
import type {
  Defined,
  RootCarried,
  RootContent,
  RootOperation,
  RootPath,
  UseOf,
} from '../../../root.js';

import { printMediaType } from '../../grammar/media-type.js';
import { printMethod } from '../../grammar/method.js';
import { printStatus } from '../../grammar/status.js';
import { isIgnoredOfResponse, isIgnoredParameter, repeatedHeaders } from '../../headers.js';

import { writeSecurity, writeTagUsed } from './api.js';
import { object, objectOf, placeOf } from './writing.js';
import type { Writing } from './writing.js';

type Styled = Extract<RootCarried, { readonly by: 'shape' }>['styled'];
type Style = Styled['style'];
type Parameter = Defined<'parameter'>['is'];
type Location = Parameter['location'];

/** The style of a place that states none. */
const STYLES: Readonly<Record<Location, Style>> = {
  path: 'simple',
  header: 'simple',
  query: 'form',
  cookie: 'form',
  'whole-query': 'form',
};

export function writePath(
  writing: Writing,
  { path, item, ...left }: Omit<RootPath, 'template'>,
  api: DefinitionId,
): JsonValue {
  nothingElse(left);
  const found = writing.part('path-item', item, api, { step: 'path', path });
  if (found === undefined) {
    return null;
  }
  const { from, parameters, operations, summary, description, servers, extensions, ...unnamed } =
    found.is;
  const others = { from, summary, description, servers, extensions };
  writing.others(placeOf(found.id), 'what is said of a path', others, unnamed);
  return object({
    parameters: writeParameters(writing, parameters, found.id),
    ...Object.fromEntries(
      operations.map(({ method, operation, ...rest }) => {
        nothingElse(rest);
        return [
          methodKey(writing, method, found.id),
          writeOperation(writing, operation, found.id, { step: 'method', method }),
        ];
      }),
    ),
  });
}

function methodKey(writing: Writing, method: Method, path: DefinitionId): string {
  const key = printMethod(method);
  if (method.method === 'other' || method.method === 'query') {
    writing.unsayable(placeOf(path), 'methods', key);
  }
  return key;
}

function writeOperation(
  writing: Writing,
  use: UseOf<'operation'>,
  path: DefinitionId,
  step: Step,
): JsonValue {
  const found = writing.part('operation', use, path, step);
  if (found === undefined) {
    return null;
  }
  const { id } = found;
  const {
    name,
    summary,
    description,
    tags,
    parameters,
    body,
    responses,
    deprecated,
    security,
    more,
    callbacks,
    servers,
    extensions,
    responsesExtensions,
    ...left
  } = found.is;
  const others = { more, callbacks, servers, extensions, responsesExtensions };
  writing.others(placeOf(id), 'an operation', others, left);
  return object({
    operationId: name,
    summary,
    description,
    tags: tags.length === 0 ? undefined : tags.map((tag) => writeTagUsed(writing, tag, id)),
    deprecated: writing.fact(id, 'deprecated', deprecated, false),
    security: security && writeSecurity(writing, security, id),
    parameters: writeParameters(writing, parameters, id),
    requestBody: body && writeBody(writing, body, id),
    responses: responses && writeResponses(writing, responses, id),
  });
}

/** One list, which is not written where it is empty: the model does not tell it from none. */
function writeParameters(
  writing: Writing,
  uses: readonly UseOf<'parameter'>[],
  holder: DefinitionId,
): JsonValue | undefined {
  return uses.length === 0 ? undefined : uses.map((use) => writeParameter(writing, use, holder));
}

/** Its step is in the identity it has, since a use does not say a parameter's name. */
function writeParameter(
  writing: Writing,
  use: UseOf<'parameter'>,
  holder: DefinitionId,
): JsonValue {
  const { target } = use.edge;
  const step = resolvedIn(target)?.place.at(-1);
  const found = writing.part('parameter', use, holder, ...(step === undefined ? [] : [step]));
  if (found === undefined) {
    return null;
  }
  const { id } = found;
  const {
    name,
    location,
    description,
    required,
    deprecated,
    mayBeEmpty,
    carried,
    example,
    examples,
    extensions,
    ...left
  } = found.is;
  writing.others(placeOf(id), 'a parameter', { example, examples, extensions }, left);
  if (location === 'whole-query') {
    writing.unsayable(placeOf(id), 'a place of a parameter', location);
  }
  if (isIgnoredParameter({ name, location })) {
    writing.unsayable(placeOf(id), 'a parameter', 'a header of this name is ignored');
  }
  return object({
    name,
    in: location,
    description,
    required: writing.fact(id, 'required', required, false),
    deprecated: writing.fact(id, 'deprecated', deprecated, false),
    allowEmptyValue: inQueryOnly(
      writing,
      found,
      'a value that may be empty',
      writing.fact(id, 'may-be-empty', mayBeEmpty, false),
    ),
    ...writeCarried(writing, carried, id, STYLES[location], (reserved) =>
      inQueryOnly(writing, found, 'reserved characters', reserved),
    ),
  });
}

/** A fact that only a parameter in a query may state. Elsewhere `false` goes without saying. */
function inQueryOnly(
  writing: Writing,
  { id, is }: Defined<'parameter'>,
  what: string,
  value: boolean | undefined,
): boolean | undefined {
  if (is.location !== 'query' && value === true) {
    writing.unsayable(placeOf(id), what, is.location);
  }
  return is.location === 'query' ? value : undefined;
}

/** The schema of a value and how it is written as text. */
function writeCarried(
  writing: Writing,
  carried: RootCarried,
  id: DefinitionId,
  usual: Style,
  reservedOf: (reserved: boolean | undefined) => boolean | undefined,
): Readonly<Record<string, JsonValue | undefined>> {
  if (carried.by === 'media') {
    writing.owed(placeOf(id), 'a value carried by a media type', carried.range.type);
    return {};
  }
  const { by: _by, shape, styled, ...left } = carried;
  const { style, explode, reserved, ...others } = styled;
  nothingElse(left);
  nothingElse(others);
  if (style === 'cookie') {
    writing.unsayable(placeOf(id), 'a style', style);
  }
  return {
    style: writing.fact(id, 'style', style, usual),
    explode: writing.fact(id, 'explode', explode, style === 'form'),
    allowReserved: reservedOf(writing.fact(id, 'reserved', reserved, false)),
    schema: writing.shape(shape, placeOf(id)),
  };
}

function writeBody(writing: Writing, use: UseOf<'body'>, operation: DefinitionId): JsonValue {
  const found = writing.part('body', use, operation, { step: 'body' });
  if (found === undefined) {
    return null;
  }
  const { id } = found;
  const { description, required, content, extensions, ...left } = found.is;
  writing.others(placeOf(id), 'a body', { extensions }, left);
  return object({
    description,
    required: writing.fact(id, 'required', required, false),
    content: writeContent(writing, content, id),
  });
}

function writeResponses(
  writing: Writing,
  responses: NonNullable<RootOperation['responses']>,
  operation: DefinitionId,
): JsonValue {
  if (responses.length === 0) {
    writing.unsayable(placeOf(operation), 'the responses', 'there is none');
  }
  return objectOf(
    responses.map(({ on, response, ...left }) => {
      nothingElse(left);
      return [
        printStatus(on),
        writeResponse(writing, response, operation, { step: 'response', on }),
      ];
    }),
  );
}

function writeResponse(
  writing: Writing,
  use: UseOf<'response'>,
  operation: DefinitionId,
  step: Step,
): JsonValue {
  const found = writing.part('response', use, operation, step);
  if (found === undefined) {
    return null;
  }
  const { id } = found;
  const { description, headers, content, summary, follows, extensions, ...left } = found.is;
  writing.others(placeOf(id), 'a response', { summary, follows, extensions }, left);
  if (description === undefined) {
    writing.unsayable(placeOf(id), 'a response', 'it has no description');
  }
  refuseHeaders(writing, [...headers.keys()], id);
  return object({
    description,
    headers:
      headers.size === 0
        ? undefined
        : objectOf(
            [...headers].map(([name, header]) => [name, writeHeader(writing, header, id, name)]),
          ),
    content: content.length === 0 ? undefined : writeContent(writing, content, id),
  });
}

/** Refuses the headers that OpenAPI would not read as they are held. */
function refuseHeaders(writing: Writing, names: readonly string[], id: DefinitionId): void {
  if (names.some(isIgnoredOfResponse)) {
    writing.unsayable(placeOf(id), 'a response', 'a header of this name is ignored');
  }
  if (repeatedHeaders(names).length > 0) {
    writing.unsayable(placeOf(id), 'a response', 'two headers of one name');
  }
}

function writeHeader(
  writing: Writing,
  use: UseOf<'header'>,
  response: DefinitionId,
  name: string,
): JsonValue {
  const found = writing.part('header', use, response, { step: 'header', name });
  if (found === undefined) {
    return null;
  }
  const { id } = found;
  const { description, required, deprecated, carried, example, examples, extensions, ...left } =
    found.is;
  writing.others(placeOf(id), 'a header', { example, examples, extensions }, left);
  if (carried.by === 'shape' && carried.styled.style !== 'simple') {
    writing.unsayable(placeOf(id), 'a style of a header', carried.styled.style);
  }
  return object({
    description,
    required: writing.fact(id, 'required', required, false),
    deprecated: writing.fact(id, 'deprecated', deprecated, false),
    ...writeCarried(writing, carried, id, 'simple', (reserved) => {
      if (reserved === true) {
        writing.unsayable(placeOf(id), 'reserved characters', 'header');
      }
      return undefined;
    }),
  });
}

function writeContent(
  writing: Writing,
  content: readonly RootContent[],
  holder: DefinitionId,
): JsonValue {
  return objectOf(
    content.map(({ range, media, ...left }) => {
      const text = printMediaType(range);
      nothingElse(left);
      const found = writing.part('media', media, holder, { step: 'media', range });
      if (found === undefined) {
        return [text, null];
      }
      const { whole, each, encodings, example, examples, extensions, ...unnamed } = found.is;
      const others = { each, encodings, example, examples, extensions };
      writing.others(placeOf(found.id), 'a media type', others, unnamed);
      return [text, object({ schema: whole && writing.shape(whole, placeOf(found.id)) })];
    }),
  );
}
