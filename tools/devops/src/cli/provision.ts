import { parseArgs } from 'node:util';

import { provision } from '../core';
import { createProvisioner, loadEnvironment } from '../composition-root';
import { runCli } from './args';

/**
 * Stage 0 — Provision. Plans the environment's infrastructure, and applies it with --apply.
 *
 *   nx run devops:provision --env=dev
 *   nx run devops:provision --env=dev --apply
 */
runCli('provision', async () => {
  const { values } = parseArgs({
    options: {
      env: { type: 'string', short: 'e' },
      apply: { type: 'boolean', default: false },
    },
  });
  if (!values.env) {
    throw new Error('--env is required, e.g. --env=dev');
  }

  const env = await loadEnvironment(values.env);
  const apply = values.apply ?? false;
  const plan = await provision(env, createProvisioner(env), { apply });

  console.log(`\n${env.name}: ${plan.summary}${apply && plan.hasChanges ? ' and applied' : ''}`);
});
