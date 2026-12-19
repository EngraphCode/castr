/**
 * How a value is written as XML.
 *
 * OpenAPI spells this two ways, and they are one value here. `attribute: true` and
 * `nodeType: attribute` are the kind `attribute`. `wrapped: true` on a list and
 * `nodeType: element` are the kind `element`; a list with neither is the kind `none`.
 * `text`, `cdata`, and `none` for anything but a list are in OpenAPI 3.2 alone, so a writer
 * of 3.1 has no words for them.
 */

import type { Extensions } from './extensions.js';

/** The name of an element or an attribute. */
interface XmlName {
  /**
   * Stated in place of the name its definition, its field or its list gives it. Absent, it is
   * that name, and follows it when the definition or the field is renamed.
   */
  readonly name?: string;
  readonly namespace?: string;
  readonly prefix?: string;
}

/** What a shape is in an XML document. Only a node that has a name can be given one. */
type XmlNode =
  /** An element. One whose value is a string, a number or a boolean holds it as text. */
  | { readonly kind: 'element'; readonly named: XmlName }
  | { readonly kind: 'attribute'; readonly named: XmlName }
  | { readonly kind: 'text' }
  | { readonly kind: 'cdata' }
  /** No node of its own: what is inside it stands directly in what is around it. */
  | { readonly kind: 'none' };

/**
 * What is said of how a value is written as XML. Absent, a shape that is a reference or a
 * list is no node, and any other is an element. A reader whose source means another node by
 * its silence says which: a composition with a reference in it is an element if the reference
 * is a branch its source wrote, and no node if its source wrote other keywords beside `$ref`.
 */
interface AsXml {
  readonly node: XmlNode;
  readonly extensions: Extensions;
}

export interface InXml {
  readonly asXml?: AsXml;
}
