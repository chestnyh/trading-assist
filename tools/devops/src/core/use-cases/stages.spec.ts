import { build, deploy, provision, release, rollback, run } from './index';
import { devEnvironment, FakeProvisioner, RecordingDeployer, resolverFor } from '../testing/fakes';

const setUp = () => {
  const deployer = new RecordingDeployer();
  return {
    log: deployer.log,
    deployer,
    dependencies: { deployers: resolverFor(deployer), provisioner: new FakeProvisioner() },
  };
};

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

describe('stages', () => {
  it('build, release and run each walk the elements in the listed order', async () => {
    const { log, dependencies } = setUp();

    await build(devEnvironment, '1.4.0', dependencies);
    await release(devEnvironment, '1.4.0', dependencies);
    await run(devEnvironment, '1.4.0', dependencies);

    expect(log).toEqual([
      'build database@1.4.0',
      'build api@1.4.0',
      'build web@1.4.0',
      'release database@1.4.0',
      'release api@1.4.0',
      'release web@1.4.0',
      'run database@1.4.0',
      'run api@1.4.0',
      'run web@1.4.0',
    ]);
  });

  it('passes the infrastructure outputs to release and run', async () => {
    const { deployer, dependencies } = setUp();
    const contexts: unknown[] = [];
    deployer.run = async (_element, context) => {
      contexts.push(context.infra);
    };

    await run(devEnvironment, '1.4.0', dependencies);

    expect(contexts[0]).toEqual({
      containerRegistry: { url: 'registry.example.com', repositories: { api: 'registry.example.com/api' } },
    });
  });

  it('rolls back by running an earlier version, without building or releasing', async () => {
    const { log, dependencies } = setUp();

    await rollback(devEnvironment, '1.3.2', dependencies);

    expect(log).toEqual(['run database@1.3.2', 'run api@1.3.2', 'run web@1.3.2']);
  });
});

describe('deploy', () => {
  it('runs Build → Release → Run for every element', async () => {
    const { log, dependencies } = setUp();

    await deploy(devEnvironment, '1.4.0', dependencies);

    expect(log.map((entry) => entry.split(' ')[0])).toEqual([
      'build', 'build', 'build',
      'release', 'release', 'release',
      'run', 'run', 'run',
    ]);
  });

  it('fails before building anything when an element kind has no deployer', async () => {
    const deployer = new RecordingDeployer();

    await expect(
      deploy(devEnvironment, '1.4.0', {
        deployers: resolverFor(deployer, ['static-site']),
        provisioner: new FakeProvisioner(),
      }),
    ).rejects.toThrow('No deployer for kind "static-site"');
    expect(deployer.log).toEqual([]);
  });

  it('fails before building anything when an element cannot do a later stage', async () => {
    const { log, deployer, dependencies } = setUp();
    deployer.checkReady = (element, stages) => {
      if (element.name === 'api' && stages.includes('run')) {
        throw new Error('api cannot run');
      }
    };

    await expect(deploy(devEnvironment, '1.4.0', dependencies)).rejects.toThrow('api cannot run');
    expect(log).toEqual([]);
  });

  it('stops at the first failing stage', async () => {
    const { log, deployer, dependencies } = setUp();
    deployer.release = async (element) => {
      throw new Error(`release of ${element.name} failed`);
    };

    await expect(deploy(devEnvironment, '1.4.0', dependencies)).rejects.toThrow(
      'release of database failed',
    );
    expect(log.some((entry) => entry.startsWith('run'))).toBe(false);
  });
});
