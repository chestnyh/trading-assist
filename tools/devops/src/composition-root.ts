import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import {
  ContainerServiceDeployer,
  DockerImageBuilder,
  EcrImageRegistry,
  MigrationDeployer,
  StaticSiteDeployer,
} from './adapters/deployers';
import type { ContainerRuntime, ImageBuilder, ImageRegistry } from './adapters/deployers';
import { TerraformProvisioner } from './adapters/provisioning/terraform';
import type { DeployerResolver, ElementDeployer, Environment, InfrastructureProvisioner } from './core';
import { CommandRunner } from './shared/command-runner';
import { devopsRoot, workspaceRoot } from './shared/paths';

/**
 * The only place that knows concrete adapters. It reads `config/<env>.json` and
 * builds what's named there. Switching a tool, or supporting a new kind of
 * element, means adding an adapter and registering it below.
 */

const runner = new CommandRunner();

const provisioners: Record<string, () => InfrastructureProvisioner> = {
  terraform: () =>
    new TerraformProvisioner(runner, join(devopsRoot, 'infrastructure', 'terraform', 'environments')),
};

// Tools used by container services, chosen with adapters.containerBuilder / containerRegistry / containerRuntime.
const imageBuilders: Record<string, () => ImageBuilder> = {
  docker: () => new DockerImageBuilder(runner, workspaceRoot),
};
const imageRegistries: Record<string, () => ImageRegistry> = {
  ecr: () => new EcrImageRegistry(runner),
};
// None chosen yet (e.g. EC2 + Docker Compose, or ECS).
const containerRuntimes: Record<string, () => ContainerRuntime> = {};

/** One deployer per element kind. */
const deployerFactories: Record<string, (env: Environment) => ElementDeployer> = {
  'container-service': (env) =>
    new ContainerServiceDeployer(
      pick(imageBuilders, env.adapters['containerBuilder'] ?? 'docker', 'containerBuilder'),
      pick(imageRegistries, env.adapters['containerRegistry'] ?? 'ecr', 'containerRegistry'),
      env.adapters['containerRuntime']
        ? pick(containerRuntimes, env.adapters['containerRuntime'], 'containerRuntime')
        : undefined,
    ),
  'static-site': () => new StaticSiteDeployer(runner, workspaceRoot),
  migration: () => new MigrationDeployer(runner, workspaceRoot),
};

/** Reads and checks `config/<name>.json`. */
export async function loadEnvironment(name: string): Promise<Environment> {
  const file = join(devopsRoot, 'config', `${name}.json`);
  const env = JSON.parse(await readFile(file, 'utf8')) as Environment;

  if (env.name !== name) {
    throw new Error(`${file}: "name" is "${env.name}", expected "${name}"`);
  }
  if (!env.adapters?.['provisioner']) {
    throw new Error(`${file}: "adapters.provisioner" is required`);
  }
  if (!Array.isArray(env.elements)) {
    throw new Error(`${file}: "elements" must be a list`);
  }
  return env;
}

export function createProvisioner(env: Environment): InfrastructureProvisioner {
  return pick(provisioners, env.adapters['provisioner'], 'provisioner');
}

/** Resolves a deployer per element kind, creating each one once. */
export function createDeployers(env: Environment): DeployerResolver {
  const created = new Map<string, ElementDeployer>();
  return (kind) => {
    let deployer = created.get(kind);
    if (!deployer) {
      const create = deployerFactories[kind];
      if (!create) {
        throw new Error(
          `No deployer for element kind "${kind}" (available: ${Object.keys(deployerFactories).join(', ')})`,
        );
      }
      deployer = create(env);
      created.set(kind, deployer);
    }
    return deployer;
  };
}

function pick<T>(factories: Record<string, () => T>, name: string, kind: string): T {
  const create = factories[name];
  if (!create) {
    const known = Object.keys(factories).join(', ') || 'none yet';
    throw new Error(`Unknown ${kind} adapter "${name}" (available: ${known})`);
  }
  return create();
}
