import type { Environment } from '../models';
import type { DeployerResolver, InfrastructureProvisioner, Stage } from '../ports';

export interface BuildDependencies {
  deployers: DeployerResolver;
}

export interface StageDependencies extends BuildDependencies {
  provisioner: InfrastructureProvisioner;
}

/**
 * Stage 1 — Build: builds every element of the environment for `version`.
 * Needs no infrastructure, so it can run on every commit or pull request.
 */
export async function build(env: Environment, version: string, { deployers }: BuildDependencies) {
  checkReady(env, deployers, ['build']);
  for (const element of env.elements) {
    await deployers(element.kind).build(element, { env, version });
  }
}

/** Stage 2 — Release: stores every element's built artifact so the version can be run. */
export async function release(
  env: Environment,
  version: string,
  { deployers, provisioner }: StageDependencies,
) {
  checkReady(env, deployers, ['release']);
  const infra = await provisioner.outputs(env);
  for (const element of env.elements) {
    await deployers(element.kind).release(element, { env, version, infra });
  }
}

/**
 * Stage 3 — Run: makes the released `version` live, element by element, in the
 * order the environment lists them (e.g. migrations before services).
 */
export async function run(
  env: Environment,
  version: string,
  { deployers, provisioner }: StageDependencies,
) {
  checkReady(env, deployers, ['run']);
  const infra = await provisioner.outputs(env);
  for (const element of env.elements) {
    await deployers(element.kind).run(element, { env, version, infra });
  }
}

/**
 * Rollback: the Run stage with an earlier, already released version. Nothing is
 * rebuilt. Database migrations aren't reversed: running old code must work with
 * the current schema.
 */
export function rollback(env: Environment, version: string, dependencies: StageDependencies) {
  return run(env, version, dependencies);
}

/** The whole pipeline for one version: Build → Release → Run. Provisioning stays separate. */
export async function deploy(env: Environment, version: string, dependencies: StageDependencies) {
  // Check every element first, so nothing is built when a later stage can't run.
  checkReady(env, dependencies.deployers, ['build', 'release', 'run']);

  await build(env, version, dependencies);
  await release(env, version, dependencies);
  await run(env, version, dependencies);
}

/** Resolves every element's deployer and lets it reject stages it can't do, before any work. */
function checkReady(env: Environment, deployers: DeployerResolver, stages: Stage[]): void {
  for (const element of env.elements) {
    deployers(element.kind).checkReady?.(element, stages);
  }
}
