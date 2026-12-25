/**
 * Detect drift between the transplant's handoff/contract surfaces and the repo
 * they describe — the structural form of the §6 "continuity is substrate" rule
 * (if a behaviour must be automatic, it needs a rule, not just a skill).
 *
 * This pure helper handles the load-bearing, fragile-by-nature check: total
 * PDR-estate count claims in prose. The runtime (`validate-drift.ts`) supplies
 * the surface contents and the actual on-disk PDR file count, and separately
 * checks that load-bearing anchor paths resolve.
 *
 * Design rule: a drift-validator must be MORE conservative than the drift it
 * catches, or it becomes drift. So it matches only DEFINITE whole-estate
 * phrasings and skips approximate ("~90") claims — it errs toward false
 * negatives (an unrecognised phrasing is unchecked) over false positives (a
 * false positive would falsely red-gate the build, i.e. become the rot).
 *
 * @packageDocumentation
 */

/** A single drift finding: a surface that disagrees with the repo. */
export interface DriftViolation {
  /** The surface (file) carrying the drifted claim, or the unresolved anchor path. */
  readonly surface: string;
  /** Human-readable description of the disagreement. */
  readonly detail: string;
}

/**
 * Patterns that denote a DEFINITE claim about the total PDR-estate size. Curated
 * narrowly so legitimate sub-counts ("8 cites across 10 PDRs") and approximate
 * claims ("~90 PDRs", handled by the prefix guard below) are never matched.
 */
const TOTAL_PDR_CLAIM_PATTERNS: readonly RegExp[] = [
  /\b(\d+)-PDR\b/g, // "the 91-PDR estate"
  /\ball (\d+) PDRs?\b/g, // "all 91 PDR files transplanted"
];

/** Characters/words that, immediately before a number, mark it as approximate. */
function isApproximate(content: string, matchIndex: number): boolean {
  const before = content.slice(Math.max(0, matchIndex - 16), matchIndex).toLowerCase();
  return /(~|≈|approx\.?|approximately|about|around|circa|roughly)\s*$/.test(before);
}

/**
 * Find total-PDR-estate count claims that disagree with the actual file count.
 *
 * @param surfaces - Named handoff/contract surfaces and their text content.
 * @param actualCount - The true number of `PDR-*.md` decision-record files.
 * @returns One violation per drifted definite claim. Empty when every recognised
 *   claim equals `actualCount`.
 *
 * @example
 *
 * ```ts
 * findPdrCountDrift([{ name: 'README.md', content: 'the 92-PDR estate' }], 91);
 * // [{ surface: 'README.md', detail: 'claims "92-PDR" but 91 PDR files exist' }]
 * ```
 */
export function findPdrCountDrift(
  surfaces: ReadonlyArray<{ readonly name: string; readonly content: string }>,
  actualCount: number,
): readonly DriftViolation[] {
  const violations: DriftViolation[] = [];
  for (const { name, content } of surfaces) {
    for (const pattern of TOTAL_PDR_CLAIM_PATTERNS) {
      for (const match of content.matchAll(pattern)) {
        if (match.index !== undefined && isApproximate(content, match.index)) {
          continue;
        }
        const claimed = Number(match[1]);
        if (Number.isFinite(claimed) && claimed !== actualCount) {
          violations.push({
            surface: name,
            detail: `claims "${match[0].trim()}" but ${actualCount} PDR files exist`,
          });
        }
      }
    }
  }
  return violations;
}

/**
 * Detect drift between the single-sourced gitleaks security pin
 * (`.claude/hooks/_lib/gitleaks-pin.env`, read by both the SessionStart
 * provisioning hook and the CI secret-scan step), `.gitleaks.toml`'s declared
 * `minVersion` and the version that the copied rules in `.rules.gitleaks.toml`
 * name. gitleaks treats `minVersion` as a WARNING only
 * (measured 2026-08-22: a config requiring 9.99.0 scanned and exited 0 under
 * 8.30.0), so this drift is silent by construction at scan time — the gate
 * has to live here, where it fails closed in pre-commit and CI.
 */
export function findGitleaksPinDrift(
  pinEnvContent: string,
  gitleaksTomlContent: string,
  rulesTomlContent: string,
): DriftViolation[] {
  // Grammar first (the class-kill): every non-blank, non-comment line must be
  // a plain assignment of one of the two pinned keys. Any other shell-valid
  // form (`export KEY=…`, quoting, extra keys, sourcing) is a violation, so
  // the shell consumers and this validator cannot diverge on what they read.
  const lines = pinEnvContent.split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) {
      continue;
    }
    if (!/^(?:GITLEAKS_VERSION|GITLEAKS_SHA256_LINUX_X64)=\S+$/.test(trimmed)) {
      return [
        {
          surface: '.claude/hooks/_lib/gitleaks-pin.env',
          detail:
            `line ${index + 1} ("${trimmed}") is outside the pin-file grammar — only ` +
            `comments, blanks, and plain GITLEAKS_VERSION=/GITLEAKS_SHA256_LINUX_X64= ` +
            `assignments are valid, so shell consumers and this validator cannot diverge`,
        },
      ];
    }
  }

  const pinMatches = [...pinEnvContent.matchAll(/^GITLEAKS_VERSION=(\S+)\s*$/gm)];
  if (pinMatches.length === 0) {
    return [
      {
        surface: '.claude/hooks/_lib/gitleaks-pin.env',
        detail: 'GITLEAKS_VERSION= line not found — the security pin has no readable source',
      },
    ];
  }
  if (pinMatches.length > 1) {
    return [
      {
        surface: '.claude/hooks/_lib/gitleaks-pin.env',
        detail:
          `${pinMatches.length} GITLEAKS_VERSION= assignments found — shell consumers use ` +
          `the last, so the pin must have exactly one`,
      },
    ];
  }
  const pinMatch = pinMatches[0];
  const minVersionMatch = /^minVersion = "([^"]+)"\s*$/m.exec(gitleaksTomlContent);
  if (!minVersionMatch) {
    return [
      {
        surface: '.gitleaks.toml',
        detail: 'minVersion = "…" line not found — the config no longer declares the version floor',
      },
    ];
  }
  const pinned = pinMatch[1];
  const declared = minVersionMatch[1];
  if (declared !== pinned) {
    return [
      {
        surface: '.gitleaks.toml',
        detail:
          `minVersion "${declared}" != pinned GITLEAKS_VERSION "${pinned}" ` +
          `(.claude/hooks/_lib/gitleaks-pin.env) — gitleaks treats minVersion as a warning ` +
          `only, so this drift scans silently`,
      },
    ];
  }
  const versionLine = `# gitleaks ${pinned}`;
  if (!rulesTomlContent.split('\n').includes(versionLine)) {
    return [
      {
        surface: '.rules.gitleaks.toml',
        detail:
          `has no line "${versionLine}", the pinned GITLEAKS_VERSION ` +
          `(.claude/hooks/_lib/gitleaks-pin.env) — copy the rules of that version again, ` +
          `as CONTRIBUTING.md says`,
      },
    ];
  }
  return [];
}
