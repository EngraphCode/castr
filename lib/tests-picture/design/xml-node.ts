/**
 * What a shape is in an XML document where nothing is said of it, and what is then left to
 * say.
 */

import { isDeepStrictEqual } from 'node:util';

import type { Shape } from './model.js';
import { nothingElse } from './nothing-else.js';

type Said = Extract<Shape, { readonly kind: 'said' }>['said'];
type XmlNode = NonNullable<Said['asXml']>['node'];

const ELEMENT: XmlNode = { kind: 'element', named: {} };
const NO_NODE: XmlNode = { kind: 'none' };

/**
 * The node of a shape of which nothing is said: none for a reference and for a list, and an
 * element for any other (OpenAPI 3.2, the XML Object, `nodeType`). It is asked of a shape in its
 * canonical form.
 */
function nodeUnsaid(shape: Shape): XmlNode {
  switch (shape.kind) {
    case 'reference':
    case 'reference-in-scope':
      return NO_NODE;
    case 'by-kind': {
      const { array, ...others } = shape.kinds;
      return array !== undefined && Object.keys(others).length === 0 ? NO_NODE : ELEMENT;
    }
    case 'absent-becomes':
    case 'tested':
    case 'said':
      return nodeUnsaid(shape.of);
    case 'rest-of':
      return nodeUnsaid(shape.over);
    case 'all': {
      // A composition of one says nothing its branch does not, unless the branch says its node.
      const [only, ...others] = shape.of;
      return others.length > 0 || saysNode(only) ? ELEMENT : nodeUnsaid(only);
    }
    case 'every':
    case 'none':
    case 'values':
    case 'some':
    case 'one':
    case 'first':
    case 'by-key':
    case 'template':
    case 'not':
    case 'when':
      return ELEMENT;
  }
}

/** What is said of a shape, without a node that is the one it has unsaid. */
export function withoutUnsaidNode(said: Said, of: Shape): Said {
  const { asXml, ...others } = said;
  if (asXml === undefined) {
    return said;
  }
  const { node, extensions, ...left } = asXml;
  nothingElse(left);
  return extensions.size === 0 && isDeepStrictEqual(node, nodeUnsaid(of)) ? others : said;
}

/** Whether a shape says what it is in XML. What it says is of it alone, not of what holds it. */
export function saysNode(shape: Shape): boolean {
  return shape.kind === 'said' && shape.said.asXml !== undefined;
}
