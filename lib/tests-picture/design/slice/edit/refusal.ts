/**
 * How an edit is refused: what was asked, and every reason it was not done.
 *
 * The reasons are a union by kind. Each kind says only what it always has, so that whoever
 * handles one is never asked whether a fact is there.
 */

import type { DefinitionId, Method, Status } from '../../model.js';
import type { faultsIn } from '../../root.js';
import type { AtLeastOne } from '../../types/at-least-one.js';
import type { Result } from '../result.js';
import type { RefusalOf } from '../refusal.js';
import type { ModelPlace } from '../write/refusal.js';

/** An operation by the name its source gives it, or by its path's own text and its method. */
export type OperationAddress =
  | { readonly by: 'name'; readonly name: string }
  | { readonly by: 'address'; readonly path: string; readonly method: Method };

export interface ResponseAddress {
  readonly operation: OperationAddress;
  readonly on: Status;
  /** The media type's own text, as the document keys the content. */
  readonly mediaType: string;
}

/** What an edit was asked to change. */
type Asked =
  | { readonly edit: 'select operations' }
  | { readonly edit: 'add a response'; readonly operation: OperationAddress; readonly on: Status }
  | ({ readonly edit: 'add a property'; readonly property: string } & ResponseAddress);

type Fault = ReturnType<typeof faultsIn>[number];

/** Nothing more than the kind and the place say. */
type NoMore = object;

/** What each kind of refusal says besides where. */
interface Whys {
  /** No operation has the address, so the place is the document's own. */
  readonly 'UNKNOWN-OPERATION': { readonly operation: OperationAddress };
  /** The operation there has no response at the status asked for. */
  readonly 'UNKNOWN-RESPONSE': NoMore;
  /** The response there has no content of the media type asked for. */
  readonly 'UNKNOWN-MEDIA-TYPE': NoMore;
  /** What would be added is there already. */
  readonly CLASH: NoMore;
  /**
   * The response refers to a schema, and the caller said to change none that way. The other
   * operations that use what would be changed are here.
   */
  readonly SHARED: { readonly sharedWith: readonly DefinitionId[] };
  /** The response holds no object to add to. */
  readonly 'NO-OBJECT': NoMore;
  /** A value that is accepted would be refused, for what it holds under the new name. */
  readonly NARROWS: NoMore;
  /**
   * In a choice of exactly one, these two branches are not seen to be apart, and the edit
   * changes one of them or both in ways that are not the same.
   */
  readonly 'MAY-MATCH-TWICE': { readonly branches: readonly [number, number] };
  /** The document made would have an edge to nothing, or another fault. */
  readonly 'DOES-NOT-HOLD-TOGETHER': { readonly fault: Fault };
  /** A link or a name still leads to an operation that was dropped. */
  readonly 'STILL-LED-TO': NoMore;
  readonly 'NOT-YET-BUILT': { readonly of: string };
}

type Kind = keyof Whys;

/** Why an edit was not made. `at` is a place in the model as it was given. */
export type Reason<K extends Kind = Kind> = {
  [Each in K]: { readonly kind: Each; readonly at: ModelPlace; readonly why: Whys[Each] };
}[K];

/** The same, with what was asked. */
export type EditRefusal<K extends Kind = Kind> = {
  [Each in K]: RefusalOf<'edit', Each, ModelPlace, Whys[Each] & { readonly asked: Asked }>;
}[K];

export type Edited<T> = Result<T, AtLeastOne<EditRefusal>>;

/** What a step of an edit made, before it is said what the edit was. */
export type Tried<T> = Result<T, AtLeastOne<Reason>>;

export function refused(...error: AtLeastOne<Reason>): Tried<never> {
  return { ok: false, error };
}

/** The value, unless there is a reason against it. */
export function unless<T>(reasons: readonly Reason[], value: T): Tried<T> {
  const [first, ...rest] = reasons;
  return first === undefined ? { ok: true, value } : refused(first, ...rest);
}

function saying<K extends Kind>(
  asked: Asked,
  { kind, at, why }: { readonly kind: K; readonly at: ModelPlace; readonly why: Whys[K] },
): EditRefusal<K> {
  return { stage: 'edit', kind, at, why: { ...why, asked } };
}

/** The result of an edit, each refusal saying what was asked. */
export function answering<T>(asked: Asked, tried: Tried<T>): Edited<T> {
  if (tried.ok) {
    return tried;
  }
  const [first, ...rest] = tried.error;
  const said = (reason: Reason): EditRefusal => saying(asked, reason);
  return { ok: false, error: [said(first), ...rest.map(said)] };
}
