import type { CommandRunner, RunOptions, RunResult } from '../../../shared/command-runner';
import { EcrImageRegistry } from './ecr-image-registry';

const infra = {
  registryUrl: '123.dkr.ecr.eu-central-1.amazonaws.com',
  repositories: { api: '123.dkr.ecr.eu-central-1.amazonaws.com/trading-assist/dev/api' },
};
const image = { app: 'api', version: '1.4.0', localReference: 'api:1.4.0' };
const reference = '123.dkr.ecr.eu-central-1.amazonaws.com/trading-assist/dev/api:1.4.0';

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
  const registry = new EcrImageRegistry(runner as unknown as CommandRunner, (region) => {
    regions.push(region);
    return { send: async () => ({ authorizationData: [{ authorizationToken: token }] }) } as never;
  });
  return { runner, regions, registry };
};

describe('EcrImageRegistry', () => {
  it('logs in, then tags and pushes the built image', async () => {
    const { runner, regions, registry } = create();

    await registry.push(image, reference, infra);

    expect(regions).toEqual(['eu-central-1']);
    expect(runner.calls).toEqual([
      {
        args: ['login', '--username', 'AWS', '--password-stdin', infra.registryUrl],
        input: 'secret-password',
      },
      { args: ['tag', 'api:1.4.0', reference] },
      { args: ['push', reference] },
    ]);
  });

  it('logs in only once per registry', async () => {
    const { runner, registry } = create();

    await registry.push(image, reference, infra);
    await registry.push(image, reference, infra);

    expect(runner.calls.filter((call) => call.args[0] === 'login')).toHaveLength(1);
  });

  it('rejects a registry URL that is not ECR', async () => {
    const { registry } = create();

    await expect(
      registry.push(image, reference, { ...infra, registryUrl: 'ghcr.io' }),
    ).rejects.toThrow('Not an ECR registry URL');
  });
});
