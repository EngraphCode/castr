/** Adds a response to one operation, at a status it says nothing of. */

import { isDeepStrictEqual } from 'node:util';

import type { Use } from '../../boundary.js';
import type { EdgeTo, MediaRange, Shape, Status, Step } from '../../model.js';
import type { Defined, Root } from '../../root.js';

import { editable, placeOf, sound, withEach } from './edited.js';
import { answering, refused } from './refusal.js';
import type { Edited, OperationAddress, Tried } from './refusal.js';

interface NewResponse {
  readonly on: Status;
  readonly description: string;
  readonly content: readonly {
    readonly range: MediaRange;
    /** A shape, or a reference to a schema the document names. */
    readonly shape: Shape;
  }[];
}

/** The document with the response added to the operation, after those it has. */
export function addResponse(
  root: Root,
  operation: OperationAddress,
  added: NewResponse,
): Edited<Root> {
  const asked = { edit: 'add a response', operation, on: added.on } as const;
  return answering(asked, withResponse(root, operation, added));
}

function withResponse(
  root: Root,
  operation: OperationAddress,
  { on, description, content }: NewResponse,
): Tried<Root> {
  const found = editable(root, operation);
  if (!found.ok) {
    return found;
  }
  const { value: to } = found;
  if (to.is.responses?.some((one) => isDeepStrictEqual(one.on, on))) {
    return refused({ kind: 'CLASH', at: placeOf(to), why: {} });
  }
  const place: readonly Step[] = [...to.id.place, { step: 'response', on }];
  const id = { ...to.id, place };
  const media = content.map(({ range, shape }): Defined<'media'> => ({
    id: { ...id, place: [...place, { step: 'media', range }] },
    aliases: [],
    is: { whole: shape, examples: new Map(), extensions: new Map() },
  }));
  const response: Defined<'response'> = {
    id,
    aliases: [],
    is: {
      description,
      headers: new Map(),
      content: content.map(({ range }) => {
        const held = { ...id, place: [...place, { step: 'media', range } as const] };
        return { range, media: { edge: edgeTo('media', held) } };
      }),
      follows: new Map(),
      extensions: new Map(),
    },
  };
  const use: Use<'response'> = { edge: edgeTo('response', id) };
  const changed = withEach(root, 'operation', (one) =>
    one === to
      ? {
          ...one,
          is: { ...one.is, responses: [...(one.is.responses ?? []), { on, response: use }] },
        }
      : one,
  );
  const { definitions } = changed;
  return sound({
    ...changed,
    definitions: {
      ...definitions,
      response: [...definitions.response, response],
      media: [...definitions.media, ...media],
    },
  });
}

function edgeTo<K extends 'media' | 'response'>(kind: K, to: Defined<K>['id']): EdgeTo<K> {
  return { kind, target: { state: 'resolved', to } };
}
