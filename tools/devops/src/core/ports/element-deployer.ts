import type { ElementDefinition, Environment, InfraOutputs } from '../models';

export type Stage = 'build' | 'release' | 'run';

/** What every stage knows: the environment and the version being deployed. */
export interface BuildContext {
  env: Environment;
  version: string;
}

/** Release and Run also know what the infrastructure provides. */
export interface StageContext extends BuildContext {
  infra: InfraOutputs;
}

/**
 * Deploys one kind of element (container service, static site, migration, …).
 * Each stage does what makes sense for that kind; a stage with nothing to do
 * simply returns.
 */
export interface ElementDeployer {
  /**
   * Optional: throws if the deployer can't do some of `stages` for this element
   * (e.g. a tool isn't configured). Called for every element before any stage
   * starts, so a pipeline never stops halfway.
   */
  checkReady?(element: ElementDefinition, stages: Stage[]): void;
  /** Stage 1: turn the element's code into an artifact for `version`. */
  build(element: ElementDefinition, context: BuildContext): Promise<void>;
  /** Stage 2: store that artifact so it can be run, now or later. */
  release(element: ElementDefinition, context: StageContext): Promise<void>;
  /** Stage 3: make the released `version` live. Rollback = run an older version. */
  run(element: ElementDefinition, context: StageContext): Promise<void>;
}

/** Finds the deployer for an element kind; throws for a kind nobody handles. */
export type DeployerResolver = (kind: string) => ElementDeployer;
