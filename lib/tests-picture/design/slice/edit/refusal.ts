/**
 * How an edit is refused: what was asked, and every reason it was not done.
 *
 * The reasons are a union by kind. Each kind says only what it always has, so that whoever
 * handles one is never asked whether a fact is there.
 */

import type { DefinitionId, Method, Status } from '../../model.js';
import type { faultsIn } from '../../root.js';
import type { Result } from '../read/source.js';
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

/** Why an edit was not made. `at` is a place in the model as it was given. */
export type Reason =
  | { readonly kind: 'UNKNOWN-OPERATION'; readonly operation: OperationAddress }
  /** The operation, at `at`, has no response at the status asked for. */
  | { readonly kind: 'UNKNOWN-RESPONSE'; readonly at: ModelPlace }
  /** The response, at `at`, has no content of the media type asked for. */
  | { readonly kind: 'UNKNOWN-MEDIA-TYPE'; readonly at: ModelPlace }
  /** What would be added is there already. */
  | { readonly kind: 'CLASH'; readonly at: ModelPlace }
  /** The response refers to a schema, and the caller said to change none that way. */
  | {
      readonly kind: 'SHARED';
      readonly at: ModelPlace;
      /** The other operations that use what would be changed. */
      readonly sharedWith: readonly DefinitionId[];
    }
  /** The response holds no object to add to. */
  | { readonly kind: 'NO-OBJECT'; readonly at: ModelPlace }
  /** A value that is accepted would be refused, for what it holds under the new name. */
  | { readonly kind: 'NARROWS'; readonly at: ModelPlace }
  /**
   * In a choice of exactly one, these two branches are not seen to be apart, and the edit
   * changes one of them or both in ways that are not the same.
   */
  | {
      readonly kind: 'MAY-MATCH-TWICE';
      readonly at: ModelPlace;
      readonly branches: readonly [number, number];
    }
  /** The document made would have an edge to nothing, or another fault. */
  | { readonly kind: 'DOES-NOT-HOLD-TOGETHER'; readonly fault: Fault }
  /** A link or a name still leads to an operation that was dropped. */
  | { readonly kind: 'STILL-LED-TO'; readonly at: ModelPlace }
  | { readonly kind: 'NOT-YET-BUILT'; readonly capability: string; readonly at: ModelPlace };

type EditRefusal = Reason & { readonly asked: Asked };

export type Edited<T> = Result<T, readonly [EditRefusal, ...EditRefusal[]]>;

/** What a step of an edit made, before it is said what the edit was. */
export type Tried<T> = Result<T, readonly [Reason, ...Reason[]]>;

export function refused(...error: readonly [Reason, ...Reason[]]): Tried<never> {
  return { ok: false, error };
}

/** The value, unless there is a reason against it. */
export function unless<T>(reasons: readonly Reason[], value: T): Tried<T> {
  const [first, ...rest] = reasons;
  return first === undefined ? { ok: true, value } : refused(first, ...rest);
}

/** The result of an edit, each refusal saying what was asked. */
export function answering<T>(asked: Asked, tried: Tried<T>): Edited<T> {
  if (tried.ok) {
    return tried;
  }
  const [first, ...rest] = tried.error;
  const said = (reason: Reason): EditRefusal => ({ ...reason, asked });
  return { ok: false, error: [said(first), ...rest.map(said)] };
}
