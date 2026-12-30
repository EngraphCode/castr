/**
 * The printed Zod module: every schema of a document at an address made of its source's
 * own names.
 *
 * - `components[name]`: a named schema;
 * - `parameters[path][method][location][name]`: what a parameter carries, those of the
 *   operation's path included;
 * - `bodies[path][method][media type]`: the content of a request;
 * - `responses[path][method][status][media type]`: the content of a response;
 * - `headers[path][method][status][name]`: what a response's header carries;
 * - `operations[name]`: for an operation its source names, its `parameters`, `bodies`,
 *   `responses` and `headers`, which are those above and no copies.
 *
 * Those names are keys and never identifiers, so any name will do. Every operation and
 * every status is there, with nothing under it where its source gives no schema. The
 * module holds schemas and nothing else a description says: that a parameter or a body is
 * required is not here.
 */

import type { Root } from '../../../root.js';
import { constant, identifier, importNamed, print } from '../../tree.js';
import { mapped } from '../refusal.js';
import type { Written } from '../refusal.js';
import { RegistryWriter } from '../registries.js';

import { DefinitionWriter } from './definitions.js';
import { ZOD } from './scope.js';

/** The text of the Zod module of a document. */
export function writeZodModule(root: Root): Written<string> {
  const schemas = new DefinitionWriter(root);
  return mapped(new RegistryWriter(root, schemas).write(), (registries) =>
    print([
      importNamed(ZOD, 'zod'),
      ...schemas.statements,
      ...registries.map(([name, registry]) => constant(identifier(name), registry, 'exported')),
    ]),
  );
}
