import type { BuiltImage, Environment } from '../models';
import type { ImageBuilder } from '../ports';

/**
 * Stage 1 — Build: builds an image of every app, tagged locally with `version`.
 * Needs no infrastructure, so it can run on every commit or pull request.
 */
export async function build(
  env: Environment,
  version: string,
  builder: ImageBuilder,
): Promise<BuiltImage[]> {
  const images: BuiltImage[] = [];
  for (const app of env.apps) {
    images.push(await builder.build(app, version));
  }
  return images;
}
