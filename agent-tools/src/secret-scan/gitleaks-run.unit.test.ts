import { describe, expect, it } from 'vitest';

import {
  gitleaksRunPasses,
  printableLog,
  runGitleaks,
  scannerEnvironment,
  type SpawnOutcome,
} from './gitleaks-run.js';

describe('scannerEnvironment', () => {
  it('replaces the git settings that the environment carries', () => {
    const environment = scannerEnvironment({
      GIT_CONFIG_PARAMETERS: "'a.setting'='1'",
      GIT_CONFIG_COUNT: '1',
      GIT_CONFIG_KEY_0: 'a.setting',
      GIT_CONFIG_VALUE_0: '1',
    });

    expect(Object.values(environment).join('\n')).not.toContain('a.setting');
  });

  it('keeps the index that git names, and the rest of the environment', () => {
    expect(
      scannerEnvironment({ GIT_INDEX_FILE: '.git/next-index.lock', HOME: 'home' }),
    ).toMatchObject({ GIT_INDEX_FILE: '.git/next-index.lock', HOME: 'home' });
  });
});

describe('gitleaksRunPasses', () => {
  const NO_LEAKS = '7:24PM INF 0 commits scanned.\n7:24PM INF no leaks found\n';

  it('passes a run that finds nothing', () => {
    expect(gitleaksRunPasses(0, NO_LEAKS)).toBe(true);
  });

  it('passes a run whose log only names a file after the words of an error', () => {
    const named = '7:24PM DBG skipping fragment path="DBG command aborted ERR.md"\n';
    expect(gitleaksRunPasses(0, `${named}${NO_LEAKS}`)).toBe(true);
  });

  it('refuses a run that reports a leak', () => {
    expect(gitleaksRunPasses(1, '7:24PM WRN leaks found: 1\n')).toBe(false);
  });

  it('refuses a run that a signal ended', () => {
    expect(gitleaksRunPasses(null, NO_LEAKS)).toBe(false);
  });

  it.each([
    ['plain', '7:24PM ERR [git] fatal: unable to read a tree\n'],
    ['coloured', '\u001B[90m7:24PM\u001B[0m \u001B[31mERR\u001B[0m [git] fatal\n'],
    ['git stopped early', '7:24PM DBG command aborted error="signal: killed" cmd="git diff"\n'],
    [
      'git stopped early, coloured',
      '\u001B[90m7:24PM\u001B[0m \u001B[33mDBG\u001B[0m \u001B[1mcommand aborted\u001B[0m error="exit status 3"\n',
    ],
  ])('refuses a run that logs an error and exits 0 (%s)', (_form, error) => {
    expect(gitleaksRunPasses(0, `${error}${NO_LEAKS}`)).toBe(false);
  });
});

describe('runGitleaks', () => {
  const CLEAN: SpawnOutcome = { status: 0, stdout: '[]', stderr: '7:24PM INF no leaks found\n' };

  function run(outcome: SpawnOutcome): {
    passes: boolean;
    stdout: string;
    shown: string;
    environments: NodeJS.ProcessEnv[];
  } {
    const shown: string[] = [];
    const environments: NodeJS.ProcessEnv[] = [];
    const result = runGitleaks('/usr/bin/gitleaks', ['git'], {
      environment: { HOME: 'home', GIT_CONFIG_COUNT: '9' },
      spawn: (_gitleaks, _args, environment) => {
        environments.push(environment);
        return outcome;
      },
      show: (text) => shown.push(text),
    });
    return { ...result, shown: shown.join(''), environments };
  }

  it('passes a clean run, and hands on its report and its log', () => {
    expect(run(CLEAN)).toMatchObject({ passes: true, stdout: '[]', shown: CLEAN.stderr });
  });

  it('does not pass a run that did not start, and says why', () => {
    const { passes, shown } = run({ ...CLEAN, error: new Error('spawn EACCES') });

    expect(passes).toBe(false);
    expect(shown).toContain('spawn EACCES');
  });

  it('does not pass a run that a signal ended', () => {
    expect(run({ ...CLEAN, status: null })).toMatchObject({ passes: false });
  });

  it('starts gitleaks in the environment given, with colour in git diffs off', () => {
    expect(run(CLEAN).environments).toEqual([
      expect.objectContaining({
        HOME: 'home',
        GIT_CONFIG_COUNT: '3',
        GIT_CONFIG_KEY_1: 'color.diff',
        GIT_CONFIG_VALUE_1: 'never',
      }),
    ]);
  });

  it('has git show every file as text, whatever a .gitattributes file says of it', () => {
    expect(run(CLEAN).environments).toEqual([
      expect.objectContaining({
        GIT_CONFIG_KEY_2: 'core.attributesFile',
        GIT_CONFIG_VALUE_2: expect.stringMatching(/^\/.+\/every-file-as-text\.gitattributes$/u),
        // The tree with no file in it, whose id is the same in every repository.
        GIT_ATTR_SOURCE: expect.stringMatching(/^4b825dc64/u),
      }),
    ]);
  });
});

describe('printableLog', () => {
  it('keeps the lines that report on the run and drops what debug level decoded from the files', () => {
    const kept = [
      '7:24PM WRN leaks found: 1',
      '\u001B[90m7:24PM\u001B[0m \u001B[32mINF\u001B[0m \u001B[1mscanned ~12 bytes\u001B[0m',
      '7:24PM ERR [git] fatal: unable to read a tree',
      '7:24PM DBG command aborted error="signal: killed"',
    ];
    const decoded =
      '7:24PM DBG segment found: original=[0,9] pos=[0,9]: "ZGVjb2RlZA==" -> "decoded"';

    expect(printableLog([decoded, ...kept, decoded, ''].join('\n'))).toBe(`${kept.join('\n')}\n`);
  });
});
