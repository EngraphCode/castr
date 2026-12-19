/**
 * Reads what an OpenAPI document says of the API as a whole, and what its parts share: the
 * schemas, the security schemes and the tags, each defined once under its name.
 */

import { named } from '../../build.js';
import type { Root, RootOperation, UseOf } from '../../root.js';

import { NO_EXTENSIONS, membersOf, part } from './reading.js';
import type { Fields, Reading } from './reading.js';
import type { SourceNode } from './source.js';

type Api = Extract<Root['entry'], { readonly entry: 'api' }>['api'];
type Security = Api['security'];
type Variable = MapValue<Api['servers'][number]['variables']>;
type MapValue<M> = M extends ReadonlyMap<string, infer V> ? V : never;

/** The document's fields, its paths not yet read. */
export function readDocumentFields(reading: Reading, document: SourceNode): Fields {
  return reading.fields(document, 'a document', [
    'openapi',
    'info',
    'servers',
    'tags',
    'externalDocs',
    'security',
    'paths',
    'components',
  ]);
}

/**
 * What a document says of the API, all but its paths. An operation is read after it, for it
 * may use only the schemes and the tags that are defined here.
 */
export function readApi(reading: Reading, fields: Fields): Omit<Api, 'paths'> {
  const info = reading.fields(reading.required(fields, 'info'), 'what is said of an API', [
    'title',
    'version',
    'summary',
    'description',
  ]);
  const externalDocs = fields.members.get('externalDocs');
  readComponents(reading, fields.members.get('components'));
  const tags = readTags(reading, fields.members.get('tags'));
  return {
    title: reading.text(reading.required(info, 'title')),
    version: reading.text(reading.required(info, 'version')),
    ...reading.words(info),
    ...(externalDocs === undefined ? {} : { more: readLink(reading, externalDocs) }),
    servers: readServers(reading, fields.members.get('servers')),
    security: readSecurity(reading, fields.members.get('security')) ?? [],
    tags,
    webhooks: new Map(),
    informationExtensions: NO_EXTENSIONS,
    componentsExtensions: NO_EXTENSIONS,
    pathsExtensions: NO_EXTENSIONS,
    extensions: NO_EXTENSIONS,
  };
}

function readLink(reading: Reading, node: SourceNode): NonNullable<Api['more']> {
  const fields = reading.fields(node, 'external documentation', ['url', 'description']);
  const url = reading.text(reading.required(fields, 'url'));
  return { url, ...reading.description(fields), extensions: NO_EXTENSIONS };
}

/** A document that names no server has one, at `/`. */
function readServers(reading: Reading, node: SourceNode | undefined): Api['servers'] {
  if (node === undefined || (node.kind === 'array' && node.items.length === 0)) {
    reading.leftUnsaid([], 'servers', 'the text');
    return [
      {
        template: '/',
        address: [{ part: 'text', text: '/' }],
        variables: new Map(),
        extensions: NO_EXTENSIONS,
      },
    ];
  }
  return reading.items(node).flatMap((item) => {
    const fields = reading.fields(item, 'a server', ['url', 'description', 'variables']);
    const url = reading.required(fields, 'url');
    const read = reading.template(url, reading.text(url));
    if (read === undefined) {
      return [];
    }
    const variables = new Map(
      reading
        .members(fields.members.get('variables'))
        .map(([name, variable]) => [name, readVariable(reading, variable)]),
    );
    for (const one of read.path) {
      if (one.part === 'variable' && !variables.has(one.name)) {
        reading.owed(url, 'a variable of a server that is not described', one.name);
      }
    }
    return [
      {
        template: read.template,
        address: read.path,
        ...reading.description(fields),
        variables,
        extensions: NO_EXTENSIONS,
      },
    ];
  });
}

function readVariable(reading: Reading, node: SourceNode): Variable {
  const fields = reading.fields(node, 'a variable of a server', ['default', 'enum', 'description']);
  const allowed = fields.members.get('enum');
  return {
    default: reading.text(reading.required(fields, 'default')),
    ...(allowed === undefined
      ? {}
      : { allowed: reading.items(allowed).map((value) => reading.text(value)) }),
    ...reading.description(fields),
    extensions: NO_EXTENSIONS,
  };
}

function readTags(reading: Reading, node: SourceNode | undefined): readonly UseOf<'tag'>[] {
  return reading.items(node).map((item) => {
    const fields = reading.fields(item, 'a tag', ['name', 'description']);
    const at = reading.required(fields, 'name');
    const name = reading.text(at);
    if (reading.holds('tag', name)) {
      reading.invalid(at, 'a tag has the name of another');
    }
    return reading.define('tag', [part('tag', name)], {
      name,
      ...reading.description(fields),
      extensions: NO_EXTENSIONS,
    });
  });
}

function readComponents(reading: Reading, node: SourceNode | undefined): void {
  if (node === undefined) {
    return;
  }
  const { members } = reading.fields(node, 'components', ['schemas', 'securitySchemes']);
  for (const [name, schema] of reading.members(members.get('schemas'))) {
    reading.define('shape', [named(name)], reading.shape(schema));
  }
  for (const [name, scheme] of reading.members(members.get('securitySchemes'))) {
    readScheme(reading, name, scheme);
  }
}

function readScheme(reading: Reading, name: string, node: SourceNode): void {
  const type = membersOf(node).get('type');
  if (type?.kind === 'string' && type.value !== 'http') {
    reading.owed(type, 'a kind of security scheme', type.value);
    return;
  }
  const fields = reading.fields(node, 'a security scheme', [
    'type',
    'scheme',
    'bearerFormat',
    'description',
  ]);
  reading.text(reading.required(fields, 'type'));
  const bearerFormat = fields.members.get('bearerFormat');
  reading.define('scheme', [part('scheme', name)], {
    ...reading.description(fields),
    deprecated: false,
    by: {
      scheme: 'http',
      name: reading.text(reading.required(fields, 'scheme')),
      ...(bearerFormat === undefined ? {} : { bearerFormat: reading.text(bearerFormat) }),
    },
    extensions: NO_EXTENSIONS,
  });
}

/** What lets a caller in, of an API or of one operation, or nothing where none is said. */
export function readSecurity(reading: Reading, node: SourceNode | undefined): Security | undefined {
  if (node === undefined) {
    return undefined;
  }
  return reading.items(node).map((requirement) =>
    reading.members(requirement).map(([name, asks]) => {
      if (!reading.holds('scheme', name)) {
        reading.owed(asks, 'a security scheme the document does not define', name);
      }
      return {
        scheme: reading.edge('scheme', [part('scheme', name)]),
        asks: reading.items(asks).map((ask) => reading.text(ask)),
      };
    }),
  );
}

/** The edge from an operation to a tag it names, which a document need not declare. */
export function readTagUsed(reading: Reading, node: SourceNode): RootOperation['tags'][number] {
  const name = reading.text(node);
  return reading.holds('tag', name)
    ? reading.edge('tag', [part('tag', name)])
    : { kind: 'tag', target: { state: 'undeclared', name } };
}
