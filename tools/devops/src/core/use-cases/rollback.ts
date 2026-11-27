import type { Environment, Release } from '../models';
import { run } from './run';
import type { RunDependencies } from './run';

/**
 * Rollback: the Run stage with an earlier, already released version.
 * Kept as its own name so the intent is clear where it's called.
 */
export function rollback(env: Environment, version: string, deps: RunDependencies): Promise<Release> {
  return run(env, version, deps);
}
