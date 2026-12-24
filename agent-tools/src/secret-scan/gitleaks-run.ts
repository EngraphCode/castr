/**
 * One run of gitleaks: how it is started, what of its log is shown and what
 * counts as a pass.
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/** What a scan learns from one run of gitleaks. */
export interface GitleaksRun {
  /** True for a clean run; false for a finding, an error or a run that did not start. */
  readonly passes: boolean;
  /** The standard output, where gitleaks writes the report that the arguments ask for. */
  readonly stdout: string;
}

/** What a finished or failed start of gitleaks gives back. */
export interface SpawnOutcome {
  /** The exit code, or null when a signal ended the run or it did not start. */
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
  /** Set when the run did not start. */
  readonly error?: Error;
}

/** What a run of gitleaks needs from its host. */
export interface GitleaksHost {
  /** The environment the run starts from. */
  readonly environment: NodeJS.ProcessEnv;
  /** Starts the gitleaks at this path and waits for it to end. */
  readonly spawn: (
    gitleaks: string,
    args: readonly string[],
    environment: NodeJS.ProcessEnv,
  ) => SpawnOutcome;
  /** Shows text to the person who runs the scan. */
  readonly show: (text: string) => void;
}

/** The attributes file by which git shows every file as text. git says nothing when it is missing. */
export const EVERY_FILE_AS_TEXT = fileURLToPath(
  new URL('every-file-as-text.gitattributes', import.meta.url),
);

/**
 * The git settings a scan needs, over whatever the person's own configuration
 * says. gitleaks reads git's plain diff, so the diff is never coloured; a large
 * change keeps its renames; and every file is shown as text. For that, git takes
 * its attributes from the file beside this one, and those of the checkout from the
 * empty tree, so no `.gitattributes` file changes what the scan reads.
 */
const GIT_SETTINGS = {
  GIT_CONFIG_COUNT: '3',
  GIT_CONFIG_KEY_0: 'diff.renameLimit',
  GIT_CONFIG_VALUE_0: '3000',
  GIT_CONFIG_KEY_1: 'color.diff',
  GIT_CONFIG_VALUE_1: 'never',
  GIT_CONFIG_KEY_2: 'core.attributesFile',
  GIT_CONFIG_VALUE_2: EVERY_FILE_AS_TEXT,
  GIT_ATTR_SOURCE: '4b825dc642cb6eb9a060e54bf8d69288fbee4904',
};

/**
 * The environment gitleaks is started with, which it passes on to the git it runs.
 * Git settings that the environment carries are replaced by `GIT_SETTINGS`.
 */
export function scannerEnvironment(environment: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return { ...environment, GIT_CONFIG_PARAMETERS: undefined, ...GIT_SETTINGS };
}

/**
 * Whether one gitleaks run passes. Its exit code speaks of leaks alone: a git
 * failure under it shows only in the log, as a line of level `ERR` or, at debug
 * level, as the message `command aborted`. Both are matched at their place in the
 * line, after the time, in colour or not.
 */
export function gitleaksRunPasses(status: number | null, log: string): boolean {
  return status === 0 && !/^\S+ \S*(?:ERR\b|DBG\S* \S*command aborted)/mu.test(log);
}

/**
 * The lines of a gitleaks log that may be shown: its own report on the run. The
 * debug level also logs text decoded from the scanned files, so of its lines only
 * `command aborted` is let through.
 */
export function printableLog(log: string): string {
  return log
    .split('\n')
    .filter((line) => /^\S+ \S*(?:(?:INF|WRN|ERR|FTL)\b|DBG\S* \S*command aborted)/u.test(line))
    .map((line) => `${line}\n`)
    .join('');
}

/** Start gitleaks as a process of its own: the `spawn` of a real run. */
export function spawnGitleaks(
  gitleaks: string,
  args: readonly string[],
  environment: NodeJS.ProcessEnv,
): SpawnOutcome {
  return spawnSync(gitleaks, [...args], {
    encoding: 'utf8',
    // The debug log grows with what is scanned; node's default limit would end a long scan.
    maxBuffer: Number.POSITIVE_INFINITY,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: environment,
  });
}

/**
 * Run gitleaks with these arguments and show the lines of its log that may be
 * shown. The arguments ask for the debug level, at which a git failure is logged.
 *
 * @param gitleaks - The absolute path the trusted resolver found.
 * @param args - The arguments, the scan's own.
 * @param host - The environment, the way to start a process and the place to show text.
 */
export function runGitleaks(
  gitleaks: string,
  args: readonly string[],
  { environment, spawn, show }: GitleaksHost,
): GitleaksRun {
  const result = spawn(gitleaks, args, scannerEnvironment(environment));
  if (result.error !== undefined) {
    show(`gitleaks failed to run: ${result.error.message}\n`);
    return { passes: false, stdout: '' };
  }
  show(printableLog(result.stderr));
  return { passes: gitleaksRunPasses(result.status, result.stderr), stdout: result.stdout };
}
