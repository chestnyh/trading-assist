import { builtImageOf, releaseOf } from '../models';
import type { Environment, Release } from '../models';
import type { ImageRegistry, InfrastructureProvisioner } from '../ports';

export interface ReleaseDependencies {
  provisioner: InfrastructureProvisioner;
  registry: ImageRegistry;
}

/**
 * Stage 2 — Release: pushes the images built for `version` to the environment's
 * registry. From then on the release can be run, now or later, without rebuilding.
 */
export async function release(
  env: Environment,
  version: string,
  { provisioner, registry }: ReleaseDependencies,
): Promise<Release> {
  const infra = await provisioner.outputs(env);
  const result = releaseOf(env, version, infra);

  for (const image of result.images) {
    await registry.push(builtImageOf(image.app, version), image.reference, infra);
  }
  return result;
}
