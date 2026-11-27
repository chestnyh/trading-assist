import { release } from '../core';
import { createProvisioner, createRegistry, loadEnvironment } from '../composition-root';
import { readStageArgs, runCli } from './args';

/**
 * Stage 2 — Release. Pushes the images built for a version to the environment's registry.
 * Run `build-images` with the same version first, on the same machine.
 *
 *   nx run devops:release --env=dev --version=1.4.0
 */
runCli('release', async () => {
  const args = readStageArgs();
  const env = await loadEnvironment(args.env);

  const result = await release(env, args.version, {
    provisioner: createProvisioner(env),
    registry: createRegistry(env),
  });

  console.log(`\nReleased ${result.version} for ${result.environment}:`);
  result.images.forEach((image) => console.log(`  ${image.app}: ${image.reference}`));
});
