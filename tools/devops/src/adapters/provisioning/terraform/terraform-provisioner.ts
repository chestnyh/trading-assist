import { join } from 'node:path';

import { parseInfraOutputs } from '../../../core';
import type { Environment, InfraOutputs, InfrastructureProvisioner, PlanResult } from '../../../core';
import type { CommandRunner } from '../../../shared/command-runner';

/** Saved plan file, so `apply` applies exactly what `plan` showed. */
const PLAN_FILE = 'tfplan';

/** Raw `terraform output -json`: one entry per output, value under `value`. */
type TerraformOutputs = Record<string, { value: unknown }>;

/**
 * Provisions with Terraform. Each environment is a root module in
 * `<environmentsDir>/<env.name>` with its own state and `backend.hcl`.
 */
export class TerraformProvisioner implements InfrastructureProvisioner {
  constructor(
    private readonly runner: CommandRunner,
    private readonly environmentsDir: string,
  ) {}

  async plan(env: Environment): Promise<PlanResult> {
    await this.init(env);
    // -detailed-exitcode: 0 = no changes, 2 = changes, anything else = error.
    const { exitCode } = await this.terraform(
      env,
      ['plan', '-input=false', '-detailed-exitcode', `-out=${PLAN_FILE}`],
      { allowedExitCodes: [0, 2] },
    );
    const hasChanges = exitCode === 2;
    return { hasChanges, summary: hasChanges ? 'Changes planned' : 'No changes' };
  }

  /** Applies the plan saved by the last {@link plan} call for this environment. */
  async apply(env: Environment): Promise<void> {
    await this.terraform(env, ['apply', '-input=false', PLAN_FILE]);
  }

  async outputs(env: Environment): Promise<InfraOutputs> {
    await this.init(env);
    const { stdout } = await this.terraform(env, ['output', '-json'], { capture: true });
    const outputs = JSON.parse(stdout) as TerraformOutputs;

    // Map Terraform output names to the tool-independent contract.
    const staticSites = outputs['static_sites']?.value as
      | Record<string, { bucket: string; distribution_id: string }>
      | undefined;

    return parseInfraOutputs({
      containerRegistry: outputs['registry_url'] && {
        url: outputs['registry_url'].value,
        repositories: outputs['repositories']?.value,
      },
      staticSites:
        staticSites &&
        Object.fromEntries(
          Object.entries(staticSites).map(([name, site]) => [
            name,
            { bucket: site.bucket, distributionId: site.distribution_id },
          ]),
        ),
    });
  }

  private async init(env: Environment): Promise<void> {
    await this.terraform(env, ['init', '-input=false', '-backend-config=backend.hcl'], {
      capture: true,
    });
  }

  private terraform(
    env: Environment,
    args: string[],
    options: { capture?: boolean; allowedExitCodes?: number[] } = {},
  ) {
    return this.runner.run('terraform', [`-chdir=${join(this.environmentsDir, env.name)}`, ...args], options);
  }
}
