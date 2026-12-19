/**
 * Where an endpoint is served, as plain data: the servers of its operation, or of its path
 * where the operation states none, or of the API where neither does.
 */

import type { Api } from '../../../boundary.js';
import type { TemplatePart } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import type { Defined } from '../../../root.js';
import { printTemplate } from '../../grammar/path-template.js';
import { notYetBuilt } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

/** A variable of a server's address. */
interface Variable {
  readonly name: string;
  readonly default: string;
  /** The only values it may have, where they are stated. */
  readonly allowed?: readonly string[];
  readonly description?: string;
}

export interface Server {
  /** The address as text. `parts` is the same, read. */
  readonly address: string;
  readonly parts: readonly TemplatePart[];
  readonly name?: string;
  readonly description?: string;
  readonly variables: readonly Variable[];
}

type Stated = NonNullable<Defined<'operation'>['is']['servers']>;

/** An operation or a path, and the servers it states if it states any. */
type Holder = readonly [servers: Stated | undefined, at: ModelPlace];

function writeServer(server: Stated[number]): Server {
  const {
    address,
    name,
    variables,
    description,
    // Left out, as `module.ts` says of every part.
    extensions: _extensions,
    ...left
  } = server;
  nothingElse(left);
  const written: Server = {
    address: printTemplate(address),
    parts: address,
    ...(name === undefined ? {} : { name }),
    ...(description === undefined ? {} : { description }),
    variables: [...variables].map(([variable, stated]) => {
      const {
        default: usual,
        allowed,
        description: words,
        extensions: _beside,
        ...others
      } = stated;
      nothingElse(others);
      return {
        name: variable,
        default: usual,
        ...(allowed === undefined ? {} : { allowed }),
        ...(words === undefined ? {} : { description: words }),
      };
    }),
  };
  return written;
}

/**
 * The servers of the first that states any, the API's being last. "If a `servers` array is
 * specified at the Path Item Object or OpenAPI Object level, it will be overridden by this
 * value" (Operation Object, `servers`). What an empty one would put in place of those is not
 * said, so it is refused.
 */
export function writeServers(
  holders: readonly Holder[],
  api: Api,
  of: ModelPlace,
): Written<readonly Server[]> {
  const [servers, at] = holders.find(([stated]) => stated !== undefined) ?? [api.servers, of];
  return servers === undefined || servers.length === 0
    ? notYetBuilt(at, 'servers', 'a list of none')
    : { ok: true, value: servers.map(writeServer) };
}
