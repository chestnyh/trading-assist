import type { Environment, InfraOutputs } from '../../../core';
import { ContainerServiceDeployer } from './container-service-deployer';
import type { ContainerRuntime, ImageBuilder, ImageRegistry } from './ports';

const env: Environment = { name: 'dev', adapters: {}, elements: [] };
const api = { name: 'api', kind: 'container-service', dockerfile: 'apps/api/Dockerfile' };
const infra: InfraOutputs = {
  containerRegistry: { url: 'registry.example.com', repositories: { api: 'registry.example.com/api' } },
};

const create = (withRuntime = true) => {
  const log: string[] = [];
  const builder: ImageBuilder = { build: async (file, ref) => void log.push(`build ${file} -> ${ref}`) };
  const registry: ImageRegistry = { push: async (from, to) => void log.push(`push ${from} -> ${to}`) };
  const runtime: ContainerRuntime = { run: async (service, ref) => void log.push(`run ${service} ${ref}`) };
  return { log, deployer: new ContainerServiceDeployer(builder, registry, withRuntime ? runtime : undefined) };
};

describe('ContainerServiceDeployer', () => {
  it('builds <name>:<version>, pushes it to the repository and runs that image', async () => {
    const { log, deployer } = create();

    await deployer.build(api, { env, version: '1.4.0' });
    await deployer.release(api, { env, version: '1.4.0', infra });
    await deployer.run(api, { env, version: '1.4.0', infra });

    expect(log).toEqual([
      'build apps/api/Dockerfile -> api:1.4.0',
      'push api:1.4.0 -> registry.example.com/api:1.4.0',
      'run api registry.example.com/api:1.4.0',
    ]);
  });

  it('needs a dockerfile setting', async () => {
    const { deployer } = create();

    await expect(
      deployer.build({ name: 'api', kind: 'container-service' }, { env, version: '1' }),
    ).rejects.toThrow('Element "api" needs a "dockerfile" setting');
  });

  it('fails when the infrastructure has no repository for the element', async () => {
    const { deployer } = create();

    await expect(
      deployer.release({ ...api, name: 'worker' }, { env, version: '1', infra }),
    ).rejects.toThrow('No container repository for "worker"');
    await expect(deployer.release(api, { env, version: '1', infra: {} })).rejects.toThrow(
      'no container registry',
    );
  });

  it('fails to run without a container runtime', async () => {
    const { deployer } = create(false);

    await expect(deployer.run(api, { env, version: '1', infra })).rejects.toThrow(
      '"api" can\'t run: no container runtime configured',
    );
    expect(() => deployer.checkReady(api, ['build', 'release'])).not.toThrow();
    expect(() => deployer.checkReady(api, ['run'])).toThrow('no container runtime configured');
  });
});
