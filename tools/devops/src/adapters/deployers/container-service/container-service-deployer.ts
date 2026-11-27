import { elementSetting } from '../../../core';
import type {
  BuildContext,
  ContainerRegistryOutputs,
  ElementDefinition,
  ElementDeployer,
  Stage,
  StageContext,
} from '../../../core';
import type { ContainerRuntime, ImageBuilder, ImageRegistry } from './ports';

/**
 * Deploys an element that runs as a container (kind `container-service`).
 *
 * Settings: `dockerfile` — path relative to the workspace root.
 *
 * - Build: builds the image locally as `<element>:<version>`.
 * - Release: pushes it to the element's repository as `<repository>:<version>`.
 * - Run: starts that image in the container runtime.
 */
export class ContainerServiceDeployer implements ElementDeployer {
  constructor(
    private readonly builder: ImageBuilder,
    private readonly registry: ImageRegistry,
    private readonly runtime?: ContainerRuntime,
  ) {}

  checkReady(element: ElementDefinition, stages: Stage[]): void {
    elementSetting(element, 'dockerfile');
    if (stages.includes('run') && !this.runtime) {
      throw new Error(
        `"${element.name}" can't run: no container runtime configured (set adapters.containerRuntime)`,
      );
    }
  }

  async build(element: ElementDefinition, { version }: BuildContext): Promise<void> {
    await this.builder.build(elementSetting(element, 'dockerfile'), localReference(element, version));
  }

  async release(element: ElementDefinition, context: StageContext): Promise<void> {
    const registry = registryOf(context);
    await this.registry.push(
      localReference(element, context.version),
      remoteReference(element, context.version, registry),
      registry,
    );
  }

  async run(element: ElementDefinition, context: StageContext): Promise<void> {
    if (!this.runtime) {
      throw new Error(
        `"${element.name}" can't run: no container runtime configured (set adapters.containerRuntime)`,
      );
    }
    const reference = remoteReference(element, context.version, registryOf(context));
    await this.runtime.run(element.name, reference, context.env);
  }
}

function localReference(element: ElementDefinition, version: string): string {
  return `${element.name}:${version}`;
}

function remoteReference(
  element: ElementDefinition,
  version: string,
  registry: ContainerRegistryOutputs,
): string {
  const repository = registry.repositories[element.name];
  if (!repository) {
    throw new Error(`No container repository for "${element.name}" in the infrastructure`);
  }
  return `${repository}:${version}`;
}

function registryOf({ infra }: StageContext): ContainerRegistryOutputs {
  if (!infra.containerRegistry) {
    throw new Error('The infrastructure provides no container registry');
  }
  return infra.containerRegistry;
}
