import type { Environment, Release } from '../models';
import type { AppRuntime, ImageBuilder, ImageRegistry, InfrastructureProvisioner } from '../ports';
import { build } from './build';
import { release } from './release';
import { run } from './run';

export interface DeployDependencies {
  provisioner: InfrastructureProvisioner;
  builder: ImageBuilder;
  registry: ImageRegistry;
  runtime: AppRuntime;
}

/** The whole pipeline for one version: Build → Release → Run. Provisioning stays separate. */
export async function deploy(
  env: Environment,
  version: string,
  { provisioner, builder, registry, runtime }: DeployDependencies,
): Promise<Release> {
  await build(env, version, builder);
  await release(env, version, { provisioner, registry });
  return run(env, version, { provisioner, runtime });
}
