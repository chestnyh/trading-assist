import type { ContainerRegistryOutputs, Environment } from '../../../core';

/**
 * The tools a container service is deployed with. They're specific to containers,
 * so they live with this deployer, not in the core.
 */

/** Build: turns a Dockerfile into a local image (Docker, Buildah, …). */
export interface ImageBuilder {
  build(dockerfile: string, localReference: string): Promise<void>;
}

/** Release: stores a local image in a registry (ECR, GHCR, …). */
export interface ImageRegistry {
  push(localReference: string, remoteReference: string, registry: ContainerRegistryOutputs): Promise<void>;
}

/** Run: runs an image as a service (EC2 + Docker Compose, ECS, Kubernetes, …). */
export interface ContainerRuntime {
  run(service: string, imageReference: string, env: Environment): Promise<void>;
}
