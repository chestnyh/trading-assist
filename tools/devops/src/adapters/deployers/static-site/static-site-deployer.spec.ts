import type { Environment, InfraOutputs } from '../../../core';
import type { CommandRunner, RunOptions, RunResult } from '../../../shared/command-runner';
import { StaticSiteDeployer } from './static-site-deployer';

const env: Environment = { name: 'dev', adapters: {}, elements: [] };
const web = { name: 'web', kind: 'static-site', project: 'web-app', outputPath: 'dist/apps/web' };
const infra: InfraOutputs = { staticSites: { web: { bucket: 'web-bucket', distributionId: 'E123' } } };

const create = () => {
  const calls: { command: string; args: string[]; cwd?: string }[] = [];
  const runner = {
    run: async (command: string, args: string[], options: RunOptions = {}): Promise<RunResult> => {
      calls.push({ command, args, cwd: options.cwd });
      return { exitCode: 0, stdout: '' };
    },
  };
  return { calls, deployer: new StaticSiteDeployer(runner as unknown as CommandRunner, '/repo') };
};

describe('StaticSiteDeployer', () => {
  it('builds the Nx project', async () => {
    const { calls, deployer } = create();

    await deployer.build(web, { env, version: '1.4.0' });

    expect(calls).toEqual([
      { command: 'pnpm', args: ['nx', 'run', 'web-app:build', '--configuration=production'], cwd: '/repo' },
    ]);
  });

  it('uploads the build to a release folder of its version', async () => {
    const { calls, deployer } = create();

    await deployer.release(web, { env, version: '1.4.0', infra });

    expect(calls[0].args).toEqual([
      's3', 'sync', '/repo/dist/apps/web', 's3://web-bucket/releases/1.4.0/', '--delete',
    ]);
  });

  it('makes the release live and clears the CDN cache', async () => {
    const { calls, deployer } = create();

    await deployer.run(web, { env, version: '1.4.0', infra });

    expect(calls.map((call) => call.args)).toEqual([
      ['s3', 'sync', 's3://web-bucket/releases/1.4.0/', 's3://web-bucket/live/', '--delete'],
      ['cloudfront', 'create-invalidation', '--distribution-id', 'E123', '--paths', '/*'],
    ]);
  });

  it('fails when the infrastructure has no hosting for the site', async () => {
    const { deployer } = create();

    await expect(deployer.run(web, { env, version: '1', infra: {} })).rejects.toThrow(
      'No static site hosting for "web"',
    );
  });
});
