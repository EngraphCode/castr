/**
 * What an endpoint says by name of the document's shared parts: its tags, and the schemes
 * that let a caller in, each with what kind it is.
 */

import { nothingElse } from '../../../nothing-else.js';
import type { Use } from '../../../boundary.js';
import type { Defined } from '../../../root.js';
import { mapped, notYetBuilt } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';
import { placeOf } from '../types/members.js';

import type { EndpointScheme, SchemeKind } from './endpoint.js';

/** The name that a scheme or a tag is filed under. */
export function nameOf(part: Defined<'scheme'> | Defined<'tag'>): Written<string> {
  const step = part.id.place.at(-1);
  if (step?.step !== 'part') {
    return notYetBuilt(placeOf(part), 'names', 'a scheme or a tag with no name');
  }
  const { step: _step, kind: _kind, name, ...left } = step;
  nothingElse(left);
  return { ok: true, value: name };
}

/**
 * The name of a tag the document does not declare, or nothing where it may hold the tag. One
 * that is referred to, and not named, has no name to give, and is found nowhere.
 */
export function undeclaredTag(edge: Use<'tag'>['edge']): string | undefined {
  const { kind: _kind, target, ...left } = edge;
  nothingElse(left);
  if (target.state !== 'undeclared') {
    return undefined;
  }
  const { state: _state, called, ...others } = target;
  nothingElse(others);
  if (called.by === 'reference') {
    const { by: _by, reference: _reference, ...more } = called;
    nothingElse(more);
    return undefined;
  }
  const { by: _by, name, ...more } = called;
  nothingElse(more);
  return name;
}

/** A scheme as an endpoint states it, with the scopes or roles that the endpoint asks. */
export function writeScheme(
  scheme: Defined<'scheme'>,
  asks: readonly string[],
): Written<EndpointScheme> {
  const name = nameOf(scheme);
  if (!name.ok) {
    return name;
  }
  const { by, description, deprecated } = scheme.is;
  return mapped(writeKind(by, placeOf(scheme)), (kind) => ({
    scheme: name.value,
    asks,
    kind,
    ...(description === undefined ? {} : { description }),
    deprecated,
  }));
}

function writeKind(by: Defined<'scheme'>['is']['by'], at: ModelPlace): Written<SchemeKind> {
  switch (by.scheme) {
    case 'http': {
      const { scheme, name, bearerFormat, ...left } = by;
      nothingElse(left);
      const format = bearerFormat === undefined ? {} : { bearerFormat };
      return { ok: true, value: { by: scheme, name, ...format } };
    }
    case 'key': {
      const { scheme, name, location, ...left } = by;
      nothingElse(left);
      return { ok: true, value: { by: scheme, in: location, name } };
    }
    case 'mutual-tls': {
      const { scheme, ...left } = by;
      nothingElse(left);
      return { ok: true, value: { by: scheme } };
    }
    case 'open-id': {
      const { scheme, discovery, ...left } = by;
      nothingElse(left);
      return { ok: true, value: { by: scheme, discovery } };
    }
    case 'oauth2':
      return notYetBuilt(at, 'security', 'the flows of OAuth 2');
  }
}
