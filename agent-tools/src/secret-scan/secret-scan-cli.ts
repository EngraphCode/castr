/**
 * The program that `.husky/pre-commit` calls to scan what is staged. It exits
 * non-zero for a finding, for an error and where gitleaks is not in a trusted
 * place. The commits already made are scanned by `pnpm secrets:scan`.
 */
import { existsSync } from 'node:fs';

import { writeErrorLine } from '../core/terminal-output.js';
import { runGitleaks, spawnGitleaks } from './gitleaks-run.js';
import { runStagedSecretScan } from './run-staged-secret-scan.js';

process.exitCode = runStagedSecretScan({
  indexFile: process.env.GIT_INDEX_FILE,
  exists: existsSync,
  run: (gitleaks, args) =>
    runGitleaks(gitleaks, args, {
      environment: process.env,
      spawn: spawnGitleaks,
      show: (text) => process.stderr.write(text),
    }),
  say: writeErrorLine,
});
