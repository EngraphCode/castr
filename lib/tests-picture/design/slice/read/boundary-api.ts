/**
 * Reads what an OpenAPI document says of the API as a whole, and what its parts share: the
 * schemas, the security schemes and the tags, each defined once under its name.
 */

import { named } from '../../build.js';
import type { Operation, Use } from '../../boundary.js';
import type { Root } from '../../root.js';
import { atLeastOne } from '../../shapes.js';

import { schemeName } from '../grammar/scheme-name.js';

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
        address: [{ part: 'text', text: '/' }],
        variables: new Map(),
        extensions: NO_EXTENSIONS,
      },
    ];
  }
  return reading.items(node).flatMap((item) => {
    const fields = reading.fields(item, 'a server', ['url', 'description', 'variables']);
    const url = reading.required(fields, 'url');
    const address = reading.template(url, reading.text(url));
    if (address === undefined) {
      return [];
    }
    const variables = new Map(
      reading
        .members(fields.members.get('variables'))
        .map(([name, variable]) => [name, readVariable(reading, variable)]),
    );
    for (const one of address) {
      if (one.part === 'variable' && !variables.has(one.name)) {
        reading.owed(url, 'a variable of a server that is not described', one.name);
      }
    }
    return [
      {
        address,
        ...reading.description(fields),
        variables,
        extensions: NO_EXTENSIONS,
      },
    ];
  });
}

function readVariable(reading: Reading, node: SourceNode): Variable {
  const fields = reading.fields(node, 'a variable of a server', ['default', 'enum', 'description']);
  const stated = fields.members.get('enum');
  const allowed = atLeastOne(reading.items(stated).map((value) => reading.text(value)));
  if (stated?.kind === 'array' && allowed === undefined) {
    reading.invalid(stated, 'a variable of a server may take no value');
  }
  return {
    default: reading.text(reading.required(fields, 'default')),
    ...(allowed === undefined ? {} : { allowed }),
    ...reading.description(fields),
    extensions: NO_EXTENSIONS,
  };
}

function readTags(reading: Reading, node: SourceNode | undefined): readonly Use<'tag'>[] {
  return reading.items(node).map((item) => {
    const fields = reading.fields(item, 'a tag', ['name', 'description']);
    const at = reading.required(fields, 'name');
    const name = reading.text(at);
    if (reading.holds('tag', name)) {
      reading.invalid(at, 'a tag has the name of another');
    }
    return reading.define(item, 'tag', [part('tag', name)], {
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
    reading.name(schema, [named(name)]);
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
  reading.define(node, 'scheme', [part('scheme', name)], {
    ...reading.description(fields),
    deprecated: false,
    by: {
      scheme: 'http',
      name: schemeName(reading.text(reading.required(fields, 'scheme'))),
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
export function readTagUsed(reading: Reading, node: SourceNode): Operation['tags'][number] {
  const name = reading.text(node);
  return reading.holds('tag', name)
    ? reading.edge('tag', [part('tag', name)])
    : { kind: 'tag', target: { state: 'undeclared', called: { by: 'name', name } } };
}
