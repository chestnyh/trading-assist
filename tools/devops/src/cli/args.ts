import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';

export interface StageArgs {
  env: string;
  version: string;
}

/**
 * Reads `--env` and `--version` for a stage. Without `--version`, the current
 * git commit is used, unless `requireVersion` is set (e.g. for rollback).
 */
export function readStageArgs({ requireVersion = false } = {}): StageArgs {
  const { values } = parseArgs({
    allowPositionals: true,
    options: {
      env: { type: 'string', short: 'e' },
      version: { type: 'string', short: 'v' },
    },
  });
  if (!values.env) {
    throw new Error('--env is required, e.g. --env=dev');
  }
  if (requireVersion && !values.version) {
    throw new Error('--version is required, e.g. --version=1.3.2');
  }
  return { env: values.env, version: values.version ?? currentCommit() };
}

/** Runs a CLI entry point and exits with 1 on failure. */
export function runCli(name: string, main: () => Promise<void>): void {
  main().catch((error: Error) => {
    console.error(`${name} failed: ${error.message}`);
    process.exit(1);
  });
}

function currentCommit(): string {
  return execFileSync('git', ['rev-parse', '--short', 'HEAD']).toString().trim();
}
