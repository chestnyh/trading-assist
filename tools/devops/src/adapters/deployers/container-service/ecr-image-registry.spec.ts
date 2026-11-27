import type { CommandRunner, RunOptions, RunResult } from '../../../shared/command-runner';
import { EcrImageRegistry } from './ecr-image-registry';

const registry = {
  url: '123.dkr.ecr.eu-central-1.amazonaws.com',
  repositories: { api: '123.dkr.ecr.eu-central-1.amazonaws.com/trading-assist/dev/api' },
};
const remote = '123.dkr.ecr.eu-central-1.amazonaws.com/trading-assist/dev/api:1.4.0';

class FakeRunner {
  readonly calls: { args: string[]; input?: string }[] = [];

  async run(_command: string, args: string[], options: RunOptions = {}): Promise<RunResult> {
    this.calls.push({ args, input: options.input });
    return { exitCode: 0, stdout: '' };
  }
}

const create = () => {
  const runner = new FakeRunner();
  const regions: string[] = [];
  const token = Buffer.from('AWS:secret-password').toString('base64');
  const ecr = new EcrImageRegistry(runner as unknown as CommandRunner, (region) => {
    regions.push(region);
    return { send: async () => ({ authorizationData: [{ authorizationToken: token }] }) } as never;
  });
  return { runner, regions, ecr };
};

describe('EcrImageRegistry', () => {
  it('logs in, then tags and pushes the image', async () => {
    const { runner, regions, ecr } = create();

    await ecr.push('api:1.4.0', remote, registry);

    expect(regions).toEqual(['eu-central-1']);
    expect(runner.calls).toEqual([
      { args: ['login', '--username', 'AWS', '--password-stdin', registry.url], input: 'secret-password' },
      { args: ['tag', 'api:1.4.0', remote] },
      { args: ['push', remote] },
    ]);
  });

  it('logs in only once per registry', async () => {
    const { runner, ecr } = create();

    await ecr.push('api:1.4.0', remote, registry);
    await ecr.push('api:1.4.1', remote, registry);

    expect(runner.calls.filter((call) => call.args[0] === 'login')).toHaveLength(1);
  });

  it('rejects a registry URL that is not ECR', async () => {
    const { ecr } = create();

    await expect(ecr.push('api:1', remote, { ...registry, url: 'ghcr.io' })).rejects.toThrow(
      'Not an ECR registry URL',
    );
  });
});
