/**
 * The audit of a Zod module's source: what a reader of its schemas at runtime could not
 * see, found with the type checker. No finding means that each default is proven to be
 * data, and that nothing else the runtime hides was found.
 *
 * What it does not look for:
 *
 * - A schema changed after it is made by a module that is run and not typed: a prototype
 *   or a `_zod.run` replaced by a script imported for its effects.
 * - A type that is untrue: a declaration file that does not say what its source does, or a
 *   schema held inside another value whose whole type is then cast.
 * - A registry of the author's own.
 *
 * It sees as much as the checker is given: a program opened without the module's own
 * compiler options leaves an import by a path alias unresolved, and that is refused.
 */

import { auditDefaults } from './audit-defaults.js';
import { auditDependencies } from './audit-dependencies.js';
import { auditRoutes } from './audit-routes.js';
import type { Audited, Finding } from './audit-source.js';

/** Everything the audit refuses in these modules and in all they import. */
export function audit(audited: Audited): Finding[] {
  return [...auditDefaults(audited), ...auditRoutes(audited), ...auditDependencies(audited)];
}
