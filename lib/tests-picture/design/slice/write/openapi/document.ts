/**
 * Writes an OpenAPI 3.1 document from the model's root, as a value.
 *
 * Every definition the root holds is written, or refused by name. A fact the record says
 * its source left unsaid is left unsaid again, while it is still what saying nothing means.
 */

import { isDeepStrictEqual } from 'node:util';

import type { JsonValue } from '../../../../refusals/judge.js';
import { DOCUMENT } from '../../../build.js';
import type { DefinitionId } from '../../../model.js';
import type { Root } from '../../../root.js';
import { printTemplate } from '../../grammar/path-template.js';
import { printVersion } from '../../grammar/version.js';
import { VERSIONS_3_1 } from '../../openapi-versions.js';
import { notYetBuilt } from '../refusal.js';
import type { Written } from '../refusal.js';

import { writeApi, writeComponents } from './api.js';
import { writePath } from './operation.js';
import { Writing, object, objectOf, placeOf } from './writing.js';
import type { WriteShape } from './writing.js';

/** The version written where the source was not in one of the same line. */
const VERSION = '3.1.0';

const API: DefinitionId = { resource: DOCUMENT, place: [] };

function versionIn({ record }: Root): string | undefined {
  const stated = record.versions?.find(({ of }) => isDeepStrictEqual(of, DOCUMENT));
  return stated && printVersion(stated.is);
}

/** The document, its schemas written by the function given. */
export function writeDocument(root: Root, writeShape: WriteShape): Written<JsonValue> {
  if (root.entry.entry === 'shape') {
    return notYetBuilt(placeOf(root.entry.at), 'a document that is one schema', 'it has no API');
  }
  const writing = new Writing(root, writeShape);
  for (const { id, dynamicAnchors } of root.resources) {
    if (!isDeepStrictEqual(id, DOCUMENT) || dynamicAnchors.size > 0) {
      writing.owed(
        placeOf({ resource: id, place: [] }),
        'resources',
        id.resource === 'identified' ? id.as : 'dynamic anchors',
      );
    }
  }
  writing.refuseTheWhole();
  const version = versionIn(root);
  const { paths, ...api } = root.entry.api;
  const value = object({
    openapi: version !== undefined && VERSIONS_3_1.has(version) ? version : VERSION,
    ...writeApi(writing, api, API),
    paths:
      paths &&
      objectOf(paths.map((one) => [printTemplate(one.path), writePath(writing, one, API)])),
    components: writeComponents(writing),
  });
  writing.refuseUnwritten();
  return writing.result(value);
}
