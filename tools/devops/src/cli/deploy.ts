import { deploy } from '../core';
import {
  createBuilder,
  createProvisioner,
  createRegistry,
  createRuntime,
  loadEnvironment,
} from '../composition-root';
import { readStageArgs, runCli } from './args';

/**
 * Build → Release → Run in one go.
 *
 *   nx run devops:deploy --env=dev                  # version = current git commit
 *   nx run devops:deploy --env=dev --version=1.4.0
 */
runCli('deploy', async () => {
  const args = readStageArgs();
  const env = await loadEnvironment(args.env);

  // Resolve every adapter before building anything, so a missing one fails fast.
  const dependencies = {
    provisioner: createProvisioner(env),
    builder: createBuilder(env),
    registry: createRegistry(env),
    runtime: createRuntime(env),
  };
  const result = await deploy(env, args.version, dependencies);

  console.log(`\nDeployed ${result.version} to ${result.environment}:`);
  result.images.forEach((image) => console.log(`  ${image.app}: ${image.reference}`));
});
