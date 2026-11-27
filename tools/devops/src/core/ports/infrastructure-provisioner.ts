import type { Environment, InfraOutputs } from '../models';

/** Result of a dry run: whether anything would change, plus a human-readable summary. */
export interface PlanResult {
  hasChanges: boolean;
  summary: string;
}

/** Creates and updates the infrastructure of an environment (Terraform, Pulumi, CDK, …). */
export interface InfrastructureProvisioner {
  /** Shows what {@link apply} would change, without changing anything. */
  plan(env: Environment): Promise<PlanResult>;
  /** Brings the infrastructure in line with its definition. */
  apply(env: Environment): Promise<void>;
  /** Reads what the infrastructure currently provides. */
  outputs(env: Environment): Promise<InfraOutputs>;
}
