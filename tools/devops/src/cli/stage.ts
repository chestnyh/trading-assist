import { build, deploy, release, rollback, run } from '../core';
import { createDeployers, createProvisioner, loadEnvironment } from '../composition-root';
import { readStageArgs, runCli } from './args';

/**
 * One entry point for the stages, chosen by the first argument:
 *
 *   build    — build every element for a version
 *   release  — store the built artifacts (after build, on the same machine)
 *   run      — make a released version live
 *   deploy   — build → release → run
 *   rollback — run an older, already released version (--version required)
 *
 *   ts-node src/cli/stage.ts <stage> --env=dev [--version=1.4.0]
 */
const stages = { build, release, run, deploy, rollback };
type StageName = keyof typeof stages;

const stage = process.argv[2] as StageName;

runCli(stage ?? 'stage', async () => {
  if (!(stage in stages)) {
    throw new Error(`Unknown stage "${stage}" (available: ${Object.keys(stages).join(', ')})`);
  }
  const args = readStageArgs({ requireVersion: stage === 'rollback' });
  const env = await loadEnvironment(args.env);

  await stages[stage](env, args.version, {
    deployers: createDeployers(env),
    provisioner: createProvisioner(env),
  });

  console.log(`\n${stage} of ${args.version} for ${env.name}: done`);
});
