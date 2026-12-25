/**
 * The commit's secret scan: what is staged, before it is in a commit.
 *
 * It reads the index that git commits from. git names that index to its hooks in
 * `GIT_INDEX_FILE`, and `git commit <path>` and `git commit -a` name one of their
 * own; gitleaks passes the variable on to the git it runs.
 */
import { z } from 'zod';

import type { PathExists } from '../core/trusted-binary.js';
import { resolveTrustedGitleaks } from '../core/trusted-gitleaks.js';
import { EVERY_FILE_AS_TEXT, type GitleaksRun } from './gitleaks-run.js';

/** What the staged scan needs from its host. */
export interface StagedSecretScan {
  /** The index git names in `GIT_INDEX_FILE`, or undefined when the scan is run by hand. */
  readonly indexFile: string | undefined;
  /** Existence probe, for the attributes file, the index and gitleaks. */
  readonly exists: PathExists;
  /** Runs the gitleaks at this path with these arguments. */
  readonly run: (gitleaks: string, args: readonly string[]) => GitleaksRun;
  /** Prints a line to the person who commits. */
  readonly say: (message: string) => void;
}

/**
 * The report goes to standard output as JSON, which holds the file, line and rule of each finding.
 * Name the configuration as `./.gitleaks.toml`, in exactly that form; the tests hold it.
 */
const STAGED_SCAN_ARGS = [
  'git',
  '--staged',
  '--redact=100',
  '--log-level=debug',
  '--ignore-gitleaks-allow',
  '--config=./.gitleaks.toml',
  '--report-format=json',
  '--report-path=-',
  '.',
];

/** The three fields of a finding that are shown. The others can hold text of the file. */
const findingsSchema = z.array(
  z.object({ RuleID: z.string(), File: z.string(), StartLine: z.number() }),
);

/** The report's JSON value, or undefined when it is not JSON. */
function parseReport(report: string): unknown {
  try {
    return JSON.parse(report);
  } catch {
    return undefined;
  }
}

/** One line for each finding in a report; none when the report is not one of findings. */
function findingLines(report: string): string[] {
  const findings = findingsSchema.safeParse(parseReport(report));
  return findings.success
    ? findings.data.map(({ File, StartLine, RuleID }) => `  ${File}:${StartLine} (rule ${RuleID})`)
    : [];
}

/** What a person who commits is told when the scan does not pass. */
function refusal(report: string): string {
  const lines = findingLines(report);
  if (lines.length === 0) {
    return (
      'The secret scan did not pass and gave no list of findings, so nothing is committed. ' +
      "Any lines above are gitleaks' own: mend what they name. If there are none, " +
      'check that this gitleaks is 8.30.0 or later, then run the commit again.'
    );
  }
  return [
    'What looks like a secret is staged:',
    ...lines,
    'Nothing is committed. Take the value out, stage the file again, then commit again.',
    'If the value is a git commit id (`git cat-file -t <its first nine characters>` ' +
      'prints `commit`), it is no secret: write those nine characters.',
    'Use a placeholder in an example, and keep real credentials only in .env files.',
  ].join('\n');
}

/**
 * Scan what is staged. A finding, an error of the scanner, a gitleaks that is in
 * no trusted place, and an attributes file or an index that is not there each
 * refuse the commit: git says nothing of a missing attributes file, and reads a
 * missing index as an empty one, in which there would be nothing to find.
 *
 * @returns the process exit code: 0 when the scan is clean, 1 otherwise.
 */
export function runStagedSecretScan({ indexFile, exists, run, say }: StagedSecretScan): number {
  if (!exists(EVERY_FILE_AS_TEXT)) {
    say(
      'The secret scan did not run: every-file-as-text.gitattributes is missing. Get it back with ' +
        '`git checkout origin/main -- agent-tools/src/secret-scan/every-file-as-text.gitattributes`, ' +
        'then commit again.',
    );
    return 1;
  }
  if (indexFile !== undefined && !exists(indexFile)) {
    say(
      `The secret scan cannot read what is staged: there is no index at ${indexFile}. ` +
        'Nothing is committed. Run `git commit` again; ' +
        'if you ran the scan by hand, unset GIT_INDEX_FILE first.',
    );
    return 1;
  }
  let gitleaks: string;
  try {
    gitleaks = resolveTrustedGitleaks(exists);
  } catch (error) {
    say(error instanceof Error ? error.message : String(error));
    return 1;
  }
  const { passes, stdout } = run(gitleaks, STAGED_SCAN_ARGS);
  if (passes) {
    return 0;
  }
  say(refusal(stdout));
  return 1;
}
