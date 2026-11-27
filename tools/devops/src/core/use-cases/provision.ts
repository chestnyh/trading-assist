import type { Environment } from '../models';
import type { InfrastructureProvisioner, PlanResult } from '../ports';

export interface ProvisionOptions {
  /** Apply the changes; without it, only plans. */
  apply: boolean;
}

/**
 * Stage 0 — Provision: plans the environment's infrastructure and, when asked
 * and needed, applies it. Runs when the infrastructure code changes, not on every deploy.
 */
export async function provision(
  env: Environment,
  provisioner: InfrastructureProvisioner,
  options: ProvisionOptions,
): Promise<PlanResult> {
  const plan = await provisioner.plan(env);
  if (options.apply && plan.hasChanges) {
    await provisioner.apply(env);
  }
  return plan;
}
