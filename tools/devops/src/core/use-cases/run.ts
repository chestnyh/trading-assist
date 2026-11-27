import { releaseOf } from '../models';
import type { Environment, Release } from '../models';
import type { AppRuntime, InfrastructureProvisioner } from '../ports';

export interface RunDependencies {
  provisioner: InfrastructureProvisioner;
  runtime: AppRuntime;
}

/**
 * Stage 3 — Run: starts an already released `version` in the environment.
 * Rolling back is running an older version: nothing is rebuilt.
 */
export async function run(
  env: Environment,
  version: string,
  { provisioner, runtime }: RunDependencies,
): Promise<Release> {
  const infra = await provisioner.outputs(env);
  const result = releaseOf(env, version, infra);
  await runtime.run(result, infra);
  return result;
}
