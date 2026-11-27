import type { InfraOutputs, Release } from '../models';

/** Run stage: runs released images (EC2 with Docker Compose, ECS, Kubernetes, …). */
export interface AppRuntime {
  /** Starts the release's images in its environment, replacing what runs there. */
  run(release: Release, infra: InfraOutputs): Promise<void>;
}
