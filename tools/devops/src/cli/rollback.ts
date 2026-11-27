import { rollback } from '../core';
import { createProvisioner, createRuntime, loadEnvironment } from '../composition-root';
import { readStageArgs, runCli } from './args';

/**
 * Runs an earlier, already released version again. Nothing is rebuilt.
 *
 *   nx run devops:rollback --env=dev --version=1.3.2
 */
runCli('rollback', async () => {
  const args = readStageArgs({ requireVersion: true });
  const env = await loadEnvironment(args.env);

  await rollback(env, args.version, {
    provisioner: createProvisioner(env),
    runtime: createRuntime(env),
  });

  console.log(`\nRolled ${env.name} back to ${args.version}`);
});
