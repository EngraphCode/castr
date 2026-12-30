/**
 * Reads what stands in one operation of an OpenAPI document, and in its path: parameters,
 * a body, and responses with their headers and their content.
 */

import { isDeepStrictEqual } from 'node:util';

import type { Carried, ContentEntry, Operation, Use } from '../../boundary.js';
import type { MediaRange, ParameterLocation, Shape } from '../../model.js';
import type { Defined } from '../../root.js';

import { readMediaType } from '../grammar/media-type.js';
import { readStatus } from '../grammar/status.js';
import { isIgnoredOfRequest, isIgnoredOfResponse, repeatedHeaders } from '../headers.js';

import { NO_EXTENSIONS, membersOf } from './reading.js';
import type { Fields, Place, Reading } from './reading.js';
import type { SourceNode } from './source.js';

type Location = Extract<ParameterLocation, 'path' | 'query'>;
type Styled = Extract<Carried, { readonly by: 'shape' }>['styled'];

/** The one media type whose content is read. A schema of any other says what is not built. */
const JSON_TYPE: MediaRange = { type: 'application', subtype: 'json', parameters: new Map() };

/** The style each place gives a parameter that states none. */
const STYLES: Readonly<Record<Location, Styled>> = {
  path: { style: 'simple', explode: false, reserved: false },
  query: { style: 'form', explode: true, reserved: false },
};

/** The parameters in one list. */
export interface Parameters {
  readonly uses: readonly Use<'parameter'>[];
  /** Those in the path: the node that names each, by its name. */
  readonly inPath: ReadonlyMap<string, SourceNode>;
  /** Whether every one was read, so that one which is not here is missing. */
  readonly whole: boolean;
}

/** A parameter as it is named: what tells it from the others of its list. */
interface Named {
  readonly fields: Fields;
  readonly at: SourceNode;
  readonly name: string;
  readonly location: Location;
}

/** The parameters of an operation, or those a path gives to each of its operations. */
export function readParameters(
  reading: Reading,
  node: SourceNode | undefined,
  holder: Place,
): Parameters {
  const items = reading.items(node).filter((item) => !ignoredParameter(reading, item));
  const read = items.flatMap((item) => {
    const one = namedParameter(reading, item);
    return one === undefined ? [] : [one];
  });
  for (const [index, { at, name, location }] of read.entries()) {
    if (read.findIndex((one) => one.name === name && one.location === location) < index) {
      reading.invalid(at, 'a parameter has the name and the place of another');
    }
  }
  return {
    uses: read.map((one) => readParameter(reading, one, holder)),
    inPath: new Map(
      read.flatMap(({ at, name, location }) => (location === 'path' ? [[name, at]] : [])),
    ),
    whole: read.length === items.length,
  };
}

/** Whether a parameter is one OpenAPI has its readers ignore. One that is, is named so. */
function ignoredParameter(reading: Reading, item: SourceNode): boolean {
  const name = membersOf(item).get('name');
  const location = membersOf(item).get('in');
  if (location?.kind !== 'string' || location.value !== 'header') {
    return false;
  }
  if (name?.kind !== 'string' || !isIgnoredOfRequest(name.value)) {
    return false;
  }
  reading.ignore(item, name.value, 'a parameter of a header that other fields describe');
  return true;
}

/** The name and the place of a parameter, or nothing where it was refused. */
function namedParameter(reading: Reading, item: SourceNode): Named | undefined {
  const stated = membersOf(item).get('in');
  if (stated?.kind === 'string' && stated.value !== 'path' && stated.value !== 'query') {
    reading.owed(stated, 'a place of a parameter', stated.value);
    return undefined;
  }
  const fields = reading.fields(item, 'a parameter', [
    'name',
    'in',
    'description',
    'required',
    'schema',
  ]);
  if (!fields.sound) {
    return undefined;
  }
  const location = reading.text(reading.required(fields, 'in')) === 'query' ? 'query' : 'path';
  const at = reading.required(fields, 'name');
  return { fields, at, name: reading.text(at), location };
}

function readParameter(
  reading: Reading,
  { fields, name, location }: Named,
  holder: Place,
): Use<'parameter'> {
  const place: Place = [...holder, { step: 'parameter', name, location }];
  const required =
    location === 'path' ? requiredInPath(reading, fields) : readRequired(reading, fields, place);
  reading.leftUnsaid(place, 'style', 'another fact of the part');
  reading.leftUnsaid(place, 'explode', 'another fact of the part');
  reading.leftUnsaid(place, 'reserved', 'the text');
  reading.leftUnsaid(place, 'deprecated', 'the text');
  reading.leftUnsaid(place, 'may-be-empty', 'the text');
  return reading.define(fields.node, 'parameter', place, {
    name,
    location,
    ...reading.description(fields),
    required,
    deprecated: false,
    mayBeEmpty: false,
    carried: carriedBy(reading.shape(reading.required(fields, 'schema'), place), STYLES[location]),
    examples: new Map(),
    extensions: NO_EXTENSIONS,
  });
}

function carriedBy(shape: Shape, styled: Styled): Carried {
  return { by: 'shape', shape, styled };
}

/** A parameter in a path says that it is required. */
function requiredInPath(reading: Reading, fields: Fields): true {
  const required = reading.required(fields, 'required');
  if (!reading.truth(required)) {
    reading.invalid(required, 'a parameter in a path is required');
  }
  return true;
}

/** Whether a part is required. One that does not say is not. */
function readRequired(reading: Reading, { members }: Fields, place: Place): boolean {
  const required = members.get('required');
  if (required === undefined) {
    reading.leftUnsaid(place, 'required', 'the text');
    return false;
  }
  return reading.truth(required);
}

export function readBody(reading: Reading, node: SourceNode, operation: Place): Use<'body'> {
  const fields = reading.fields(node, 'a body', ['description', 'required', 'content']);
  const place: Place = [...operation, { step: 'body' }];
  const stated = reading.required(fields, 'content');
  const content = readContent(reading, stated, place);
  return reading.define(node, 'body', place, {
    ...reading.description(fields),
    required: readRequired(reading, fields, place),
    content,
    extensions: NO_EXTENSIONS,
  });
}

function readHeaders(
  reading: Reading,
  node: SourceNode | undefined,
  response: Place,
): Defined<'response'>['is']['headers'] {
  const headers = new Map<string, Use<'header'>>();
  const stated = reading.members(node);
  const again = repeatedHeaders(stated.map(([name]) => name));
  for (const [name, header] of stated) {
    if (isIgnoredOfResponse(name)) {
      reading.ignore(header, name, 'a header of a response that its content describes');
    } else if (again.includes(name)) {
      reading.invalid(header, 'a header is another with its letters in another case');
    } else {
      headers.set(name, readHeader(reading, header, [...response, { step: 'header', name }]));
    }
  }
  return headers;
}

function readHeader(reading: Reading, node: SourceNode, place: Place): Use<'header'> {
  const fields = reading.fields(node, 'a header', ['description', 'required', 'schema']);
  const required = readRequired(reading, fields, place);
  reading.leftUnsaid(place, 'style', 'the text');
  reading.leftUnsaid(place, 'explode', 'another fact of the part');
  reading.leftUnsaid(place, 'reserved', 'the text');
  reading.leftUnsaid(place, 'deprecated', 'the text');
  return reading.define(node, 'header', place, {
    ...reading.description(fields),
    required,
    deprecated: false,
    carried: carriedBy(reading.shape(reading.required(fields, 'schema'), place), {
      style: 'simple',
      explode: false,
      reserved: false,
    }),
    examples: new Map(),
    extensions: NO_EXTENSIONS,
  });
}

export function readResponses(
  reading: Reading,
  node: SourceNode,
  operation: Place,
): NonNullable<Operation['responses']> {
  if (node.kind === 'object' && node.members.size === 0) {
    reading.invalid(node, 'the responses hold no response');
  }
  return reading.members(node).flatMap(([key, response]) => {
    const on = readStatus(key);
    if (on === undefined) {
      reading.owed(response, 'a field of the responses', key);
      return [];
    }
    return [
      { on, response: readResponse(reading, response, [...operation, { step: 'response', on }]) },
    ];
  });
}

function readResponse(reading: Reading, node: SourceNode, place: Place): Use<'response'> {
  const fields = reading.fields(node, 'a response', ['description', 'headers', 'content']);
  return reading.define(node, 'response', place, {
    description: reading.text(reading.required(fields, 'description')),
    headers: readHeaders(reading, fields.members.get('headers'), place),
    content: readContent(reading, fields.members.get('content'), place),
    follows: new Map(),
    extensions: NO_EXTENSIONS,
  });
}

function readContent(
  reading: Reading,
  node: SourceNode | undefined,
  holder: Place,
): readonly ContentEntry[] {
  let met = false;
  return reading.members(node).flatMap(([text, media]) => {
    const read = readMediaType(text);
    if (!read.ok) {
      reading.invalid(media, read.error.why);
      return [];
    }
    const { value: range } = read;
    if (!isDeepStrictEqual(range, JSON_TYPE)) {
      reading.owed(media, 'a media type', text);
      return [];
    }
    if (met) {
      reading.invalid(media, 'a media type is another of the same content, written otherwise');
      return [];
    }
    met = true;
    const { members } = reading.fields(media, 'a media type’s content', ['schema']);
    const schema = members.get('schema');
    const place: Place = [...holder, { step: 'media', range }];
    const use = reading.define(media, 'media', place, {
      ...(schema === undefined ? {} : { whole: reading.shape(schema, place) }),
      examples: new Map(),
      extensions: NO_EXTENSIONS,
    });
    return [{ range, media: use }];
  });
}
