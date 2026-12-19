/**
 * What is said of one place of a value, by every schema that applies there.
 *
 * JSON Schema collects the annotations of each schema that accepts, and says how those of a
 * few names are taken together. Nothing replaces anything: where the text gives no rule, all
 * that was said is here, the words nearest the entry first, and which of them to show is for
 * whoever shows them. Words beside a reference come before those of its target. `Heard` still
 * says of each whether a reference was followed to it, and holds the note and the node of XML
 * that a schema says of itself, which are no annotations of the value.
 */

import { isDeepStrictEqual } from 'node:util';

import type { Heard } from './evaluate.js';
import type { Constant } from './model.js';
import { nothingElse } from './nothing-else.js';
import type { Discriminator } from './types/discriminator.js';
import type { Link } from './types/link.js';

type Content = NonNullable<Heard['said']['content']>;

interface Together {
  readonly titles: readonly string[];
  readonly descriptions: readonly string[];
  /** Where a person can read more. */
  readonly links: readonly Link[];
  /** Each key said to tell schemas apart. It decides nothing. */
  readonly discriminators: readonly Discriminator[];
  /** The names of formats that decide nothing. */
  readonly formats: readonly string[];
  readonly defaults: readonly Constant[];
  /** Those of every schema, in one list (Validation 9.5). */
  readonly examples: readonly Constant[];
  /** Whether any schema says so (9.3), and so of the other two (9.4). */
  readonly deprecated: boolean;
  readonly readOnly: boolean;
  readonly writeOnly: boolean;
  /** What a string holds, by each schema that says it. */
  readonly contents: readonly Content[];
  /** Every value given to each keyword no format defines. What they mean together is not known. */
  readonly extensions: ReadonlyMap<string, readonly Constant[]>;
}

function valuesByName(
  maps: readonly (ReadonlyMap<string, Constant> | undefined)[],
): ReadonlyMap<string, readonly Constant[]> {
  const names = new Set(maps.flatMap((map) => [...(map?.keys() ?? [])]));
  return new Map([...names].map((name) => [name, distinct(maps.map((map) => map?.get(name)))]));
}

function distinct<T>(list: readonly (T | undefined)[]): readonly T[] {
  return list.filter(
    (one, index): one is T =>
      one !== undefined && list.findIndex((other) => isDeepStrictEqual(one, other)) === index,
  );
}

export function heardTogether(heard: readonly Heard[]): Together {
  const each = heard.map(({ said }) => {
    const { title, description, default: supplied, examples, ...others } = said;
    // A note is never an annotation, and a node of XML is of its own schema alone. What a program
    // calls a value, and whether it may change it, are of the program and not of the value.
    const {
      deprecated,
      direction,
      extensions,
      format,
      discriminator,
      more,
      note: _note,
      content,
      asXml: _asXml,
      entryNames: _entryNames,
      frozen: _frozen,
      ...left
    } = others;
    nothingElse(left);
    return {
      title,
      description,
      supplied,
      examples,
      deprecated,
      direction,
      extensions,
      format,
      discriminator,
      more,
      content,
    };
  });
  return {
    titles: distinct(each.map(({ title }) => title)),
    descriptions: distinct(each.map(({ description }) => description)),
    links: distinct(each.map(({ more }) => more)),
    discriminators: distinct(each.map(({ discriminator }) => discriminator)),
    formats: distinct(each.map(({ format }) => format)),
    defaults: distinct(each.map(({ supplied }) => supplied)),
    examples: each.flatMap(({ examples }) => examples ?? []),
    deprecated: each.some(({ deprecated }) => deprecated === true),
    readOnly: each.some(({ direction }) => direction === 'read-only'),
    writeOnly: each.some(({ direction }) => direction === 'write-only'),
    contents: distinct(each.map(({ content }) => content)),
    extensions: valuesByName(each.map((one) => one.extensions)),
  };
}
