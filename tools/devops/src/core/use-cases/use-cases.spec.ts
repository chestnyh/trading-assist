import { build, deploy, provision, release, rollback, run } from './index';
import {
  CallLog,
  devEnvironment,
  FakeBuilder,
  FakeProvisioner,
  FakeRegistry,
  FakeRuntime,
} from '../testing/fakes';

describe('Provision', () => {
  it('only plans by default', async () => {
    const provisioner = new FakeProvisioner();

    const plan = await provision(devEnvironment, provisioner, { apply: false });

    expect(plan.summary).toBe('1 to add');
    expect(provisioner.applied).toBe(0);
  });

  it('applies when asked and there are changes', async () => {
    const provisioner = new FakeProvisioner();

    await provision(devEnvironment, provisioner, { apply: true });

    expect(provisioner.applied).toBe(1);
  });

  it('skips apply when there is nothing to change', async () => {
    const provisioner = new FakeProvisioner({ hasChanges: false, summary: 'No changes' });

    await provision(devEnvironment, provisioner, { apply: true });

    expect(provisioner.applied).toBe(0);
  });
});

describe('Build', () => {
  it('builds every app with the version as a local image', async () => {
    const images = await build(devEnvironment, '1.4.0', new FakeBuilder());

    expect(images).toEqual([
      { app: 'api', version: '1.4.0', localReference: 'api:1.4.0' },
      { app: 'auto-trader', version: '1.4.0', localReference: 'auto-trader:1.4.0' },
    ]);
  });
});

describe('Release', () => {
  it('pushes the built images to their repositories', async () => {
    const log: CallLog = [];

    const result = await release(devEnvironment, '1.4.0', {
      provisioner: new FakeProvisioner(),
      registry: new FakeRegistry(log),
    });

    expect(log).toEqual([
      'push api:1.4.0 -> registry.example.com/api:1.4.0',
      'push auto-trader:1.4.0 -> registry.example.com/auto-trader:1.4.0',
    ]);
    expect(result.images.map((image) => image.reference)).toEqual([
      'registry.example.com/api:1.4.0',
      'registry.example.com/auto-trader:1.4.0',
    ]);
  });

  it('fails when an app has no repository', async () => {
    const provisioner = new FakeProvisioner(undefined, {
      registryUrl: 'registry.example.com',
      repositories: { api: 'registry.example.com/api' },
    });

    await expect(
      release(devEnvironment, '1.4.0', { provisioner, registry: new FakeRegistry() }),
    ).rejects.toThrow('No repository for app "auto-trader"');
  });
});

describe('Run', () => {
  it('runs the released version without building or pushing', async () => {
    const runtime = new FakeRuntime();

    const result = await run(devEnvironment, '1.4.0', { provisioner: new FakeProvisioner(), runtime });

    expect(runtime.runs).toEqual([result]);
    expect(result).toEqual({
      environment: 'dev',
      version: '1.4.0',
      images: [
        { app: 'api', reference: 'registry.example.com/api:1.4.0' },
        { app: 'auto-trader', reference: 'registry.example.com/auto-trader:1.4.0' },
      ],
    });
  });

  it('rolls back by running an earlier version', async () => {
    const runtime = new FakeRuntime();

    await rollback(devEnvironment, '1.3.2', { provisioner: new FakeProvisioner(), runtime });

    expect(runtime.runs.map((r) => r.version)).toEqual(['1.3.2']);
  });
});

describe('Deploy', () => {
  it('runs Build, Release and Run in that order', async () => {
    const log: CallLog = [];

    await deploy(devEnvironment, '1.4.0', {
      provisioner: new FakeProvisioner(),
      builder: new FakeBuilder(log),
      registry: new FakeRegistry(log),
      runtime: new FakeRuntime(log),
    });

    expect(log).toEqual([
      'build api:1.4.0',
      'build auto-trader:1.4.0',
      'push api:1.4.0 -> registry.example.com/api:1.4.0',
      'push auto-trader:1.4.0 -> registry.example.com/auto-trader:1.4.0',
      'run 1.4.0',
    ]);
  });

  it('stops before Run when a stage fails', async () => {
    const log: CallLog = [];
    const registry = new FakeRegistry(log);
    registry.push = async () => {
      throw new Error('push failed');
    };
    const runtime = new FakeRuntime(log);

    await expect(
      deploy(devEnvironment, '1.4.0', {
        provisioner: new FakeProvisioner(),
        builder: new FakeBuilder(log),
        registry,
        runtime,
      }),
    ).rejects.toThrow('push failed');
    expect(runtime.runs).toHaveLength(0);
  });
});
