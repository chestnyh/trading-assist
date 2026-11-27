import { run } from '../core';
import { createProvisioner, createRuntime, loadEnvironment } from '../composition-root';
import { readStageArgs, runCli } from './args';

/**
 * Stage 3 — Run. Starts an already released version in the environment.
 *
 *   nx run devops:run --env=dev --version=1.4.0
 */
runCli('run', async () => {
  const args = readStageArgs();
  const env = await loadEnvironment(args.env);

  const result = await run(env, args.version, {
    provisioner: createProvisioner(env),
    runtime: createRuntime(env),
  });

  console.log(`\nRunning ${result.version} in ${result.environment}`);
});
