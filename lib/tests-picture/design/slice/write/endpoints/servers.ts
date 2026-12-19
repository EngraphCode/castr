/**
 * Where an endpoint is served, as plain data: the servers of its operation, or of its path
 * where the operation states none, or of the API where neither does.
 */

import type { TemplatePart } from '../../../model.js';
import type { Defined, RootApi } from '../../../root.js';
import { notYetBuilt, refuseOthers, allOf, mapped } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

/** A variable of a server's address. */
interface Variable {
  readonly name: string;
  readonly default: string;
  /** The only values it may have, where they are stated. */
  readonly allowed?: readonly string[];
}

export interface Server {
  /** The address's own text. `parts` is the same, read. */
  readonly address: string;
  readonly parts: readonly TemplatePart[];
  readonly name?: string;
  readonly variables: readonly Variable[];
}

type Stated = NonNullable<Defined<'operation'>['is']['servers']>;

/** An operation or a path, and the servers it states if it states any. */
type Holder = readonly [servers: Stated | undefined, at: ModelPlace];

function writeServer(server: Stated[number], at: ModelPlace): Written<Server> {
  const {
    template,
    address,
    name,
    variables,
    // Said for a person to read.
    description: _description,
    extensions: _extensions,
    ...others
  } = server;
  return mapped(allOf(refuseOthers(at, 'a server', others)), () => ({
    address: template,
    parts: address,
    ...(name === undefined ? {} : { name }),
    variables: [...variables].map(([variable, { default: usual, allowed }]) => ({
      name: variable,
      default: usual,
      ...(allowed === undefined ? {} : { allowed }),
    })),
  }));
}

/**
 * The servers of the first that states any, the API's being last. "If a `servers` array is
 * specified at the Path Item Object or OpenAPI Object level, it will be overridden by this
 * value" (Operation Object, `servers`). What an empty one would put in place of those is not
 * said, so it is refused.
 */
export function writeServers(
  holders: readonly Holder[],
  api: RootApi,
  of: ModelPlace,
): Written<readonly Server[]> {
  const [servers, at] = holders.find(([stated]) => stated !== undefined) ?? [api.servers, of];
  return servers === undefined || servers.length === 0
    ? notYetBuilt(at, 'servers', 'a list of none')
    : allOf(servers.map((server) => writeServer(server, at)));
}
