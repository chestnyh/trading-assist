import { build } from '../core';
import { createBuilder, loadEnvironment } from '../composition-root';
import { readStageArgs, runCli } from './args';

/**
 * Stage 1 — Build. Builds every app's image locally, tagged `<app>:<version>`.
 *
 *   nx run devops:build-images --env=dev                  # version = current git commit
 *   nx run devops:build-images --env=dev --version=1.4.0
 */
runCli('build', async () => {
  const args = readStageArgs();
  const env = await loadEnvironment(args.env);

  const images = await build(env, args.version, createBuilder(env));

  console.log(`\nBuilt ${args.version}:`);
  images.forEach((image) => console.log(`  ${image.localReference}`));
});
