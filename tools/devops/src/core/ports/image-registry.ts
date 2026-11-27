import type { BuiltImage, InfraOutputs } from '../models';

/** Release stage: stores built images where the runtime can pull them from (ECR, GHCR, …). */
export interface ImageRegistry {
  /** Pushes a locally built image under `reference`, e.g. `<repository-url>:<version>`. */
  push(image: BuiltImage, reference: string, infra: InfraOutputs): Promise<void>;
}
