export interface RepoCheckCommandResult {
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
}

/** The commands repo-check starts, by name; the runtime finds each one's trusted absolute path. */
export type RepoCheckCommand = 'git' | 'pnpm';

export interface RepoCheckRuntime {
  runInherited(command: RepoCheckCommand, args: readonly string[]): Promise<number>;
  runCaptured(command: RepoCheckCommand, args: readonly string[]): RepoCheckCommandResult;
}

export type CheckProfileFailurePhase =
  'passed' | 'environment' | 'turbo-task' | 'post-turbo-gate' | 'check-command';

export type PostTurboGateStatus =
  'not-captured' | 'ran' | 'skipped-after-turbo-failure' | 'not-observed';

export interface CheckProfileEnvironmentEvidence {
  readonly nodeVersion: string;
  readonly platform: NodeJS.Platform;
  readonly arch: string;
  readonly pnpmStorePath: string | null;
  readonly playwrightBrowserCachePath: string;
  readonly playwrightBrowserCacheExists: boolean;
  readonly sandboxNote: string;
}

export interface CheckProfileArtifact {
  readonly command: 'pnpm check';
  readonly startedAt: string;
  readonly finishedAt: string;
  readonly durationMs: number;
  readonly exitCode: number;
  readonly turboDryGraph: string;
  readonly environment: CheckProfileEnvironmentEvidence;
  readonly outputLog?: string;
  readonly failurePhase: CheckProfileFailurePhase;
  readonly postTurboGateStatus: PostTurboGateStatus;
}
