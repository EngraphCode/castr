/**
 * Reads one operation of an OpenAPI document into the model's root: what is said of the
 * API, the operation at its path, its parameters and its responses, and the schemas the
 * document names.
 *
 * Each object has the list of the fields read of it, and any other field is refused where
 * it stands, as not yet built: whether the format knows the field is for the check of the
 * publisher's schema, which is not here. Where a value here is refused as not valid, that
 * schema or a rule the specification lists (SPEC-FV-2) refuses it.
 */

import { DOCUMENT, NONE, named } from '../../build.js';
import type { MediaRange, Method, Shape, Status, Step, TemplatePart } from '../../model.js';
import type { Defined, Definitions, Kind, Root, UseOf } from '../../root.js';

import { readTemplate } from './path-template.js';
import type { Template } from './path-template.js';
import { notRead, notYetBuilt } from './source.js';
import type { Read, Rejection, SourceNode } from './source.js';

type Api = Extract<Root['entry'], { readonly entry: 'api' }>['api'];
type Operation = Defined<'operation'>['is'];
type Response = Defined<'response'>['is'];
type Security = Api['security'];
type Unsaid = Root['record']['unsaid'][number];
type Place = readonly Step[];
type Members = ReadonlyMap<string, SourceNode>;

/** An object's members, and whether each is one that is read. */
interface Fields {
  readonly node: SourceNode;
  readonly members: Members;
  readonly sound: boolean;
}

/** An operation where it stands: under which path, by which method. */
interface Found {
  readonly address: string;
  readonly item: SourceNode;
  readonly method: Method;
  readonly node: SourceNode;
}

const NO_EXTENSIONS = new Map<string, never>();

const VERSIONS_READ: ReadonlySet<string> = new Set(['3.1.0', '3.1.1', '3.1.2']);
/** Versions of the line the reader refuses. Any other is owed: no pattern is matched here. */
const VERSIONS_REFUSED: ReadonlySet<string> = new Set([
  '3.0.0',
  '3.0.1',
  '3.0.2',
  '3.0.3',
  '3.0.4',
]);

const METHODS: ReadonlyMap<string, Method> = new Map(
  (['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'] as const).map((method) => [
    method,
    { method },
  ]),
);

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

function part(kind: 'scheme' | 'tag', name: string): Step {
  return { step: 'part', kind, name };
}

function membersOf(node: SourceNode | undefined): Members {
  return node?.kind === 'object' ? node.members : new Map<string, SourceNode>();
}

/** Every operation of a document with one name. */
function operationsNamed(document: SourceNode, name: string): readonly Found[] {
  return [...membersOf(membersOf(document).get('paths'))].flatMap(([address, item]) =>
    [...membersOf(item)].flatMap(([key, node]) => {
      const method = METHODS.get(key);
      const id = membersOf(node).get('operationId');
      return method !== undefined && id?.kind === 'string' && id.value === name
        ? [{ address, item, method, node }]
        : [];
    }),
  );
}

/**
 * Builds the parts of one operation, keeping every failure it meets. A value it returns
 * in place of one that was refused is never seen: `read` gives the refusals instead, and
 * only those that say the document is not read where there are any.
 */
class BoundaryReader {
  readonly #readShape: (node: SourceNode) => Read<Shape>;
  readonly #failures: Rejection[] = [];
  readonly #unsaid: Unsaid[] = [];
  readonly #definitions: { readonly [K in Kind]: Defined<K>[] } = {
    shape: [],
    'path-item': [],
    operation: [],
    parameter: [],
    header: [],
    body: [],
    media: [],
    response: [],
    example: [],
    follow: [],
    callback: [],
    scheme: [],
    tag: [],
  };

  constructor(readShape: (node: SourceNode) => Read<Shape>) {
    this.#readShape = readShape;
  }

  read(document: SourceNode, found: Found): Read<Root> {
    const api = this.#api(document, found);
    const unreadable = this.#failures.filter((failure) => failure.kind === 'NOT-READ');
    const [first, ...rest] = unreadable.length > 0 ? unreadable : this.#failures;
    if (first !== undefined) {
      return { ok: false, error: [first, ...rest] };
    }
    const definitions: Definitions = this.#definitions;
    return {
      ok: true,
      value: {
        entry: { entry: 'api', api },
        definitions,
        resources: [{ id: DOCUMENT, dynamicAnchors: new Map() }],
        record: { written: [], unsaid: this.#unsaid },
      },
    };
  }

  #api(document: SourceNode, found: Found): Api {
    const fields = this.#fields(document, 'a document', [
      'openapi',
      'info',
      'servers',
      'tags',
      'externalDocs',
      'security',
      'paths',
      'components',
    ]);
    const info = this.#fields(this.#required(fields, 'info'), 'what is said of an API', [
      'title',
      'version',
      'summary',
      'description',
    ]);
    const externalDocs = fields.members.get('externalDocs');
    // Before the operation, which may use only the schemes and tags these define.
    this.#components(fields.members.get('components'));
    const tags = this.#tags(fields.members.get('tags'));
    return {
      title: this.#text(this.#required(info, 'title')),
      version: this.#text(this.#required(info, 'version')),
      ...this.#words(info),
      ...(externalDocs === undefined ? {} : { more: this.#link(externalDocs) }),
      servers: this.#servers(fields.members.get('servers')),
      security: this.#security(fields.members.get('security')) ?? [],
      tags,
      paths: [this.#path(found)],
      webhooks: new Map(),
      extensions: NO_EXTENSIONS,
    };
  }

  #link(node: SourceNode): NonNullable<Api['more']> {
    const fields = this.#fields(node, 'external documentation', ['url', 'description']);
    const url = this.#text(this.#required(fields, 'url'));
    return { url, ...this.#description(fields) };
  }

  /** A document that names no server has one, at `/`. */
  #servers(node: SourceNode | undefined): Api['servers'] {
    if (node === undefined || (node.kind === 'array' && node.items.length === 0)) {
      this.#unsaid.push({
        of: { resource: DOCUMENT, place: [] },
        fact: 'servers',
        from: 'the text',
      });
      return [
        { address: [{ part: 'text', text: '/' }], variables: new Map(), extensions: NO_EXTENSIONS },
      ];
    }
    return this.#items(node).map((item) => {
      const fields = this.#fields(item, 'a server', ['url', 'description']);
      const url = this.#required(fields, 'url');
      const address = this.#template(url, this.#text(url)).path;
      if (address.some((one) => one.part === 'variable')) {
        this.#owed(url, 'variables of a server', 'the address has a variable');
      }
      return {
        address,
        ...this.#description(fields),
        variables: new Map(),
        extensions: NO_EXTENSIONS,
      };
    });
  }

  #tags(node: SourceNode | undefined): readonly UseOf<'tag'>[] {
    return this.#items(node).map((item) => {
      const fields = this.#fields(item, 'a tag', ['name', 'description']);
      const at = this.#required(fields, 'name');
      const name = this.#text(at);
      if (this.#holds('tag', name)) {
        this.#invalid(at, 'a tag has the name of another');
      }
      return this.#define('tag', [part('tag', name)], {
        name,
        ...this.#description(fields),
        extensions: NO_EXTENSIONS,
      });
    });
  }

  #components(node: SourceNode | undefined): void {
    if (node === undefined) {
      return;
    }
    const { members } = this.#fields(node, 'components', ['schemas', 'securitySchemes']);
    for (const [name, schema] of this.#members(members.get('schemas'))) {
      this.#define('shape', [named(name)], this.#shape(schema));
    }
    for (const [name, scheme] of this.#members(members.get('securitySchemes'))) {
      this.#scheme(name, scheme);
    }
  }

  #scheme(name: string, node: SourceNode): void {
    const type = membersOf(node).get('type');
    if (type?.kind === 'string' && type.value !== 'http') {
      this.#owed(type, 'a kind of security scheme', type.value);
      return;
    }
    const fields = this.#fields(node, 'a security scheme', [
      'type',
      'scheme',
      'bearerFormat',
      'description',
    ]);
    this.#text(this.#required(fields, 'type'));
    const bearerFormat = fields.members.get('bearerFormat');
    this.#define('scheme', [part('scheme', name)], {
      ...this.#description(fields),
      deprecated: false,
      by: {
        scheme: 'http',
        name: this.#text(this.#required(fields, 'scheme')),
        ...(bearerFormat === undefined ? {} : { bearerFormat: this.#text(bearerFormat) }),
      },
      extensions: NO_EXTENSIONS,
    });
  }

  #path({ address, item, method, node }: Found): Api['paths'][number] {
    const { template, path } = this.#template(item, address);
    if (template[0] !== '/') {
      this.#invalid(item, 'a path does not start with /');
    }
    // The item's other methods are other operations, which were not asked for.
    this.#fields(item, 'a path', [...METHODS.keys()]);
    const place: Place = [{ step: 'path', path }];
    const operation = this.#operation(node, path, [...place, { step: 'method', method }]);
    return {
      template,
      path,
      item: this.#define('path-item', place, {
        parameters: [],
        operations: [{ method, operation }],
        extensions: NO_EXTENSIONS,
      }),
    };
  }

  #operation(node: SourceNode, path: readonly TemplatePart[], place: Place): UseOf<'operation'> {
    const fields = this.#fields(node, 'an operation', [
      'operationId',
      'summary',
      'description',
      'tags',
      'security',
      'parameters',
      'responses',
    ]);
    const { members } = fields;
    const security = this.#security(members.get('security'));
    this.#leftUnsaid(place, 'deprecated', 'the text');
    return this.#define('operation', place, {
      name: this.#text(this.#required(fields, 'operationId')),
      ...this.#words(fields),
      tags: this.#items(members.get('tags')).map((tag) => this.#tagUsed(tag)),
      parameters: this.#parameters(node, members.get('parameters'), path, place),
      responses: this.#responses(members.get('responses'), place),
      callbacks: new Map(),
      deprecated: false,
      ...(security === undefined ? {} : { security }),
      extensions: NO_EXTENSIONS,
    });
  }

  #tagUsed(node: SourceNode): Operation['tags'][number] {
    const name = this.#text(node);
    if (!this.#holds('tag', name)) {
      this.#owed(node, 'a tag the document does not declare', name);
    }
    return this.#edge('tag', [part('tag', name)]);
  }

  #security(node: SourceNode | undefined): Security | undefined {
    if (node === undefined) {
      return undefined;
    }
    return this.#items(node).map((requirement) =>
      this.#members(requirement).map(([name, asks]) => {
        if (!this.#holds('scheme', name)) {
          this.#owed(asks, 'a security scheme the document does not define', name);
        }
        return {
          scheme: this.#edge('scheme', [part('scheme', name)]),
          asks: this.#items(asks).map((ask) => this.#text(ask)),
        };
      }),
    );
  }

  /**
   * The parameters of an operation. Those in its path are the path's variables, each once,
   * and no others. That is judged only where nothing before it is owed: what was not read
   * may be the path itself, or the parameter that is missing.
   */
  #parameters(
    operation: SourceNode,
    node: SourceNode | undefined,
    path: readonly TemplatePart[],
    place: Place,
  ): Operation['parameters'] {
    const variables = path.flatMap((one) => (one.part === 'variable' ? [one.name] : []));
    const given = new Set<string>();
    const uses = this.#items(node).flatMap((item) => {
      const read = this.#parameterFields(item);
      if (read === undefined) {
        return [];
      }
      const { fields, at, name } = read;
      if (given.has(name)) {
        this.#invalid(at, 'a parameter has the name and the place of another');
      }
      if (!variables.includes(name) && !this.#owes()) {
        this.#invalid(at, 'the path has no variable of this name');
      }
      given.add(name);
      return [this.#parameter(fields, name, place)];
    });
    const missing = variables.filter((name) => !given.has(name));
    if (missing.length > 0 && !this.#owes()) {
      this.#invalid(operation, 'a variable of the path has no parameter');
    }
    return uses;
  }

  /** What is said of a parameter in a path, or nothing where it was refused. */
  #parameterFields(
    item: SourceNode,
  ): { readonly fields: Fields; readonly at: SourceNode; readonly name: string } | undefined {
    const location = membersOf(item).get('in');
    if (location?.kind === 'string' && location.value !== 'path') {
      this.#owed(location, 'a place of a parameter', location.value);
      return undefined;
    }
    const fields = this.#fields(item, 'a parameter', [
      'name',
      'in',
      'description',
      'required',
      'schema',
    ]);
    if (!fields.sound) {
      return undefined;
    }
    this.#text(this.#required(fields, 'in'));
    const at = this.#required(fields, 'name');
    return { fields, at, name: this.#text(at) };
  }

  #parameter(fields: Fields, name: string, operation: Place): UseOf<'parameter'> {
    const required = this.#required(fields, 'required');
    if (!this.#truth(required)) {
      this.#invalid(required, 'a parameter in a path is required');
    }
    const place: Place = [...operation, { step: 'parameter', name, location: 'path' }];
    this.#leftUnsaid(place, 'style', 'another fact of the part');
    this.#leftUnsaid(place, 'explode', 'another fact of the part');
    this.#leftUnsaid(place, 'reserved', 'the text');
    this.#leftUnsaid(place, 'deprecated', 'the text');
    this.#leftUnsaid(place, 'may-be-empty', 'the text');
    return this.#define('parameter', place, {
      name,
      location: 'path',
      ...this.#description(fields),
      required: true,
      deprecated: false,
      mayBeEmpty: false,
      carried: {
        by: 'shape',
        shape: this.#shape(this.#required(fields, 'schema')),
        styled: { style: 'simple', explode: false, reserved: false },
      },
      examples: new Map(),
      extensions: NO_EXTENSIONS,
    });
  }

  #responses(node: SourceNode | undefined, operation: Place): Operation['responses'] {
    return this.#members(node).flatMap(([key, response]) => {
      const on = STATUSES.get(key);
      if (on === undefined) {
        this.#owed(response, 'a field of the responses', key);
        return [];
      }
      return [{ on, response: this.#response(response, [...operation, { step: 'response', on }]) }];
    });
  }

  #response(node: SourceNode, place: Place): UseOf<'response'> {
    const fields = this.#fields(node, 'a response', ['description', 'content']);
    return this.#define('response', place, {
      description: this.#text(this.#required(fields, 'description')),
      headers: new Map(),
      content: this.#content(fields.members.get('content'), place),
      follows: new Map(),
      extensions: NO_EXTENSIONS,
    });
  }

  #content(node: SourceNode | undefined, holder: Place): Response['content'] {
    return this.#members(node).flatMap(([text, media]) => {
      const range = MEDIA_TYPES.get(text);
      if (range === undefined) {
        this.#owed(media, 'a media type', text);
        return [];
      }
      const { members } = this.#fields(media, 'a media type’s content', ['schema']);
      const schema = members.get('schema');
      const use = this.#define('media', [...holder, { step: 'media', range }], {
        ...(schema === undefined ? {} : { whole: this.#shape(schema) }),
        examples: new Map(),
        extensions: NO_EXTENSIONS,
      });
      return [{ text, range, media: use }];
    });
  }

  #shape(node: SourceNode): Shape {
    const shape = this.#readShape(node);
    if (shape.ok) {
      return shape.value;
    }
    this.#failures.push(...shape.error);
    return NONE;
  }

  #template(node: SourceNode, text: string): Template {
    const read = readTemplate(text);
    if (read.ok) {
      return read.value;
    }
    this.#owed(node, 'an address with braces out of place', read.error.why);
    return { template: text, path: [] };
  }

  #words(fields: Fields): { readonly summary?: string; readonly description?: string } {
    const summary = fields.members.get('summary');
    return {
      ...(summary === undefined ? {} : { summary: this.#text(summary) }),
      ...this.#description(fields),
    };
  }

  #description({ members }: Fields): { readonly description?: string } {
    const node = members.get('description');
    return node === undefined ? {} : { description: this.#text(node) };
  }

  /** An object's members, each that is not one of the fields read refused where it stands. */
  #fields(node: SourceNode, what: string, read: readonly string[]): Fields {
    const members = new Map(this.#members(node));
    const others = [...members].filter(([name]) => !read.includes(name));
    for (const [name, member] of others) {
      this.#owed(member, `a field of ${what}`, name);
    }
    return { node, members, sound: node.kind === 'object' && others.length === 0 };
  }

  /** A field its object must have. One missing where something else was refused is not said. */
  #required({ node, members, sound }: Fields, name: string): SourceNode {
    const field = members.get(name);
    if (field === undefined && sound) {
      this.#invalid(node, `${name} is missing`);
    }
    return field ?? { kind: 'null', place: node.place };
  }

  #members(node: SourceNode | undefined): readonly (readonly [string, SourceNode])[] {
    if (node !== undefined && node.kind !== 'object') {
      this.#wrongKind(node, 'an object');
    }
    return [...membersOf(node)];
  }

  #items(node: SourceNode | undefined): readonly SourceNode[] {
    if (node === undefined || node.kind === 'array') {
      return node?.items ?? [];
    }
    this.#wrongKind(node, 'an array');
    return [];
  }

  #text(node: SourceNode): string {
    if (node.kind === 'string') {
      return node.value;
    }
    this.#wrongKind(node, 'text');
    return '';
  }

  #truth(node: SourceNode): boolean {
    if (node.kind === 'boolean') {
      return node.value;
    }
    this.#wrongKind(node, 'true or false');
    return true;
  }

  #define<K extends Kind>(kind: K, place: Place, is: Defined<K>['is']): UseOf<K> {
    const held: Defined<K>[] = this.#definitions[kind];
    held.push({ id: { resource: DOCUMENT, place }, aliases: [], is });
    return { edge: this.#edge(kind, place) };
  }

  #edge<K extends Kind>(kind: K, place: Place): UseOf<K>['edge'] {
    return { kind, target: { state: 'resolved', to: { resource: DOCUMENT, place } } };
  }

  #holds(kind: 'scheme' | 'tag', name: string): boolean {
    return this.#definitions[kind].some(({ id }) =>
      id.place.some((step) => step.step === 'part' && step.name === name),
    );
  }

  #leftUnsaid(place: Place, fact: Unsaid['fact'], from: Unsaid['from']): void {
    this.#unsaid.push({ of: { resource: DOCUMENT, place }, fact, from });
  }

  #owes(): boolean {
    return this.#failures.some((failure) => failure.kind === 'NOT-YET-BUILT');
  }

  #owed(node: SourceNode, capability: string, why: string): void {
    this.#failures.push(...notYetBuilt(node, capability, why).error);
  }

  #invalid(node: SourceNode, why: string): void {
    this.#failures.push(...notRead(node, 'validity', why).error);
  }

  #wrongKind(node: SourceNode, wanted: string): void {
    this.#invalid(node, `${wanted} is wanted here`);
  }
}

/** The refusal of a document for its version, which comes before any other. */
function versionRefused(document: SourceNode): ReturnType<typeof notRead> | undefined {
  const version = membersOf(document).get('openapi');
  if (version === undefined) {
    return notRead(document, 'version', 'the document states no version');
  }
  if (version.kind !== 'string') {
    return notRead(version, 'version', 'the version is not text');
  }
  if (VERSIONS_REFUSED.has(version.value)) {
    return notRead(version, 'version', version.value);
  }
  return VERSIONS_READ.has(version.value)
    ? undefined
    : notYetBuilt(version, 'a version of OpenAPI', version.value);
}

/**
 * The document's one operation of a name, read whole, with what is said of the API and the
 * schemas, tags and security schemes the document names. Its other operations are not
 * read. A schema is read by the function given, and a named one is defined under its
 * name in the document, where a reference to it points: `faultsIn` finds one that points
 * nowhere, and a caller asks it.
 */
export function readOperation(
  document: SourceNode,
  name: string,
  readShape: (node: SourceNode) => Read<Shape>,
): Read<Root> {
  const refused = versionRefused(document);
  if (refused !== undefined) {
    return refused;
  }
  const [found, second] = operationsNamed(document, name);
  if (found === undefined) {
    throw new Error(`the document has no operation named ${name}`);
  }
  if (second !== undefined) {
    return notRead(second.node, 'validity', 'an operation has the name of another');
  }
  return new BoundaryReader(readShape).read(document, found);
}
