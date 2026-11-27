import type { CommandRunner, RunOptions, RunResult } from '../../../shared/command-runner';
import { devEnvironment } from '../../../core/testing/fakes';
import { TerraformProvisioner } from './terraform-provisioner';

/** Records terraform calls and answers them like the CLI would. */
class FakeRunner {
  readonly calls: string[][] = [];

  constructor(private readonly answer: (args: string[]) => RunResult) {}

  async run(_command: string, args: string[], _options?: RunOptions): Promise<RunResult> {
    this.calls.push(args);
    return this.answer(args);
  }
}

const create = (answer: (args: string[]) => RunResult) => {
  const runner = new FakeRunner(answer);
  const provisioner = new TerraformProvisioner(runner as unknown as CommandRunner, '/infra/environments');
  return { runner, provisioner };
};

describe('TerraformProvisioner', () => {
  it('runs in the environment folder and reports planned changes', async () => {
    const { runner, provisioner } = create((args) => ({
      exitCode: args.includes('plan') ? 2 : 0,
      stdout: '',
    }));

    const plan = await provisioner.plan(devEnvironment);

    expect(plan).toEqual({ hasChanges: true, summary: 'Changes planned' });
    expect(runner.calls.map((args) => args.slice(0, 2))).toEqual([
      ['-chdir=/infra/environments/dev', 'init'],
      ['-chdir=/infra/environments/dev', 'plan'],
    ]);
  });

  it('reports no changes on exit code 0', async () => {
    const { provisioner } = create(() => ({ exitCode: 0, stdout: '' }));

    await expect(provisioner.plan(devEnvironment)).resolves.toEqual({
      hasChanges: false,
      summary: 'No changes',
    });
  });

  it('applies the saved plan', async () => {
    const { runner, provisioner } = create(() => ({ exitCode: 0, stdout: '' }));

    await provisioner.apply(devEnvironment);

    expect(runner.calls).toEqual([['-chdir=/infra/environments/dev', 'apply', '-input=false', 'tfplan']]);
  });

  it('maps terraform outputs to the InfraOutputs contract', async () => {
    const registry = '123.dkr.ecr.eu-central-1.amazonaws.com';
    const terraformOutput = {
      registry_url: { value: registry, type: 'string', sensitive: false },
      repositories: { value: { api: `${registry}/trading-assist/dev/api` } },
      static_sites: { value: { web: { bucket: 'web-bucket', distribution_id: 'E123', url: 'https://x' } } },
    };
    const { provisioner } = create((args) => ({
      exitCode: 0,
      stdout: args.includes('output') ? JSON.stringify(terraformOutput) : '',
    }));

    await expect(provisioner.outputs(devEnvironment)).resolves.toEqual({
      containerRegistry: { url: registry, repositories: { api: `${registry}/trading-assist/dev/api` } },
      staticSites: { web: { bucket: 'web-bucket', distributionId: 'E123' } },
    });
  });

  it('leaves out sections the infrastructure does not have', async () => {
    const { provisioner } = create((args) => ({
      exitCode: 0,
      stdout: args.includes('output') ? '{}' : '',
    }));

    await expect(provisioner.outputs(devEnvironment)).resolves.toEqual({});
  });

  it('fails when an output does not match the contract', async () => {
    const { provisioner } = create((args) => ({
      exitCode: 0,
      stdout: args.includes('output') ? JSON.stringify({ registry_url: { value: 'r' } }) : '',
    }));

    await expect(provisioner.outputs(devEnvironment)).rejects.toThrow('containerRegistry.repositories');
  });
});
