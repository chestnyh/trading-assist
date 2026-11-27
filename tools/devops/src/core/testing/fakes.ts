import type { ElementDefinition, Environment, InfraOutputs } from '../models';
import type {
  BuildContext,
  DeployerResolver,
  ElementDeployer,
  InfrastructureProvisioner,
  PlanResult,
  StageContext,
} from '../ports';

/** In-memory adapters for testing the core without any real tool or cloud. */

export const devEnvironment: Environment = {
  name: 'dev',
  adapters: { provisioner: 'fake' },
  elements: [
    { name: 'database', kind: 'migration' },
    { name: 'api', kind: 'container-service' },
    { name: 'web', kind: 'static-site' },
  ],
};

export const fakeInfra: InfraOutputs = {
  containerRegistry: { url: 'registry.example.com', repositories: { api: 'registry.example.com/api' } },
};

export class FakeProvisioner implements InfrastructureProvisioner {
  applied = 0;

  constructor(private readonly planResult: PlanResult = { hasChanges: true, summary: '1 to add' }) {}

  async plan(): Promise<PlanResult> {
    return this.planResult;
  }

  async apply(): Promise<void> {
    this.applied++;
  }

  async outputs(): Promise<InfraOutputs> {
    return fakeInfra;
  }
}

/** Records every stage call as "<stage> <element>@<version>" in a shared log. */
export class RecordingDeployer implements ElementDeployer {
  /** Unset by default; tests assign it to simulate a deployer that isn't ready. */
  checkReady?: ElementDeployer['checkReady'];

  constructor(readonly log: string[] = []) {}

  async build(element: ElementDefinition, { version }: BuildContext): Promise<void> {
    this.log.push(`build ${element.name}@${version}`);
  }

  async release(element: ElementDefinition, { version }: StageContext): Promise<void> {
    this.log.push(`release ${element.name}@${version}`);
  }

  async run(element: ElementDefinition, { version }: StageContext): Promise<void> {
    this.log.push(`run ${element.name}@${version}`);
  }
}

/** Resolves every kind to the same deployer, or throws for kinds listed as unknown. */
export function resolverFor(deployer: ElementDeployer, unknownKinds: string[] = []): DeployerResolver {
  return (kind) => {
    if (unknownKinds.includes(kind)) {
      throw new Error(`No deployer for kind "${kind}"`);
    }
    return deployer;
  };
}
