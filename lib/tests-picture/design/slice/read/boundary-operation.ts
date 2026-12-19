/**
 * Reads what stands in one operation of an OpenAPI document, and in its path: parameters,
 * a body, and responses with their headers and their content.
 */

import type { MediaRange, ParameterLocation, Shape, Status } from '../../model.js';
import type { Defined, RootCarried, RootContent, RootOperation, UseOf } from '../../root.js';

import { NO_EXTENSIONS, membersOf } from './reading.js';
import type { Fields, Place, Reading } from './reading.js';
import type { SourceNode } from './source.js';

type Location = Extract<ParameterLocation, 'path' | 'query'>;
type Styled = Extract<RootCarried, { readonly by: 'shape' }>['styled'];

const CODES = Array.from({ length: 500 }, (_, index) => index + 100);
const CLASSES = [
  ['1XX', 1],
  ['2XX', 2],
  ['3XX', 3],
  ['4XX', 4],
  ['5XX', 5],
] as const;

/** Every key a response may have, so that none is read by its characters. */
const STATUSES: ReadonlyMap<string, Status> = new Map<string, Status>([
  ...CODES.map((code) => [String(code), { status: 'code', code }] as const),
  ...CLASSES.map(([key, hundreds]) => [key, { status: 'class', hundreds }] as const),
  ['default', { status: 'rest' }],
]);

/** The media types read. Any other waits for the parser of their grammar. */
const MEDIA_TYPES: ReadonlyMap<string, MediaRange> = new Map([
  ['application/json', { type: 'application', subtype: 'json', parameters: new Map() }],
]);

/** The style each place gives a parameter that states none. */
const STYLES: Readonly<Record<Location, Styled>> = {
  path: { style: 'simple', explode: false, reserved: false },
  query: { style: 'form', explode: true, reserved: false },
};

/** The parameters in one list. */
export interface Parameters {
  readonly uses: readonly UseOf<'parameter'>[];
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
  const items = reading.items(node);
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
): UseOf<'parameter'> {
  const place: Place = [...holder, { step: 'parameter', name, location }];
  const required =
    location === 'path' ? requiredInPath(reading, fields) : readRequired(reading, fields, place);
  reading.leftUnsaid(place, 'style', 'another fact of the part');
  reading.leftUnsaid(place, 'explode', 'another fact of the part');
  reading.leftUnsaid(place, 'reserved', 'the text');
  reading.leftUnsaid(place, 'deprecated', 'the text');
  reading.leftUnsaid(place, 'may-be-empty', 'the text');
  return reading.define('parameter', place, {
    name,
    location,
    ...reading.description(fields),
    required,
    deprecated: false,
    mayBeEmpty: false,
    carried: carriedBy(reading.shape(reading.required(fields, 'schema')), STYLES[location]),
    examples: new Map(),
    extensions: NO_EXTENSIONS,
  });
}

function carriedBy(shape: Shape, styled: Styled): RootCarried {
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

export function readBody(reading: Reading, node: SourceNode, operation: Place): UseOf<'body'> {
  const fields = reading.fields(node, 'a body', ['description', 'required', 'content']);
  const place: Place = [...operation, { step: 'body' }];
  return reading.define('body', place, {
    ...reading.description(fields),
    required: readRequired(reading, fields, place),
    content: readContent(reading, reading.required(fields, 'content'), place),
    extensions: NO_EXTENSIONS,
  });
}

function readHeaders(
  reading: Reading,
  node: SourceNode | undefined,
  response: Place,
): Defined<'response'>['is']['headers'] {
  return new Map(
    reading
      .members(node)
      .map(([name, header]) => [
        name,
        readHeader(reading, header, [...response, { step: 'header', name }]),
      ]),
  );
}

function readHeader(reading: Reading, node: SourceNode, place: Place): UseOf<'header'> {
  const fields = reading.fields(node, 'a header', ['description', 'required', 'schema']);
  const required = readRequired(reading, fields, place);
  reading.leftUnsaid(place, 'style', 'the text');
  reading.leftUnsaid(place, 'explode', 'another fact of the part');
  reading.leftUnsaid(place, 'reserved', 'the text');
  reading.leftUnsaid(place, 'deprecated', 'the text');
  return reading.define('header', place, {
    ...reading.description(fields),
    required,
    deprecated: false,
    carried: carriedBy(reading.shape(reading.required(fields, 'schema')), {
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
  node: SourceNode | undefined,
  operation: Place,
): RootOperation['responses'] {
  return reading.members(node).flatMap(([key, response]) => {
    const on = STATUSES.get(key);
    if (on === undefined) {
      reading.owed(response, 'a field of the responses', key);
      return [];
    }
    return [
      { on, response: readResponse(reading, response, [...operation, { step: 'response', on }]) },
    ];
  });
}

function readResponse(reading: Reading, node: SourceNode, place: Place): UseOf<'response'> {
  const fields = reading.fields(node, 'a response', ['description', 'headers', 'content']);
  return reading.define('response', place, {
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
): readonly RootContent[] {
  return reading.members(node).flatMap(([text, media]) => {
    const range = MEDIA_TYPES.get(text);
    if (range === undefined) {
      reading.owed(media, 'a media type', text);
      return [];
    }
    const { members } = reading.fields(media, 'a media type’s content', ['schema']);
    const schema = members.get('schema');
    const use = reading.define('media', [...holder, { step: 'media', range }], {
      ...(schema === undefined ? {} : { whole: reading.shape(schema) }),
      examples: new Map(),
      extensions: NO_EXTENSIONS,
    });
    return [{ text, range, media: use }];
  });
}
