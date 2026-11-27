/**
 * One deployable part of the system: a backend service, the frontend, the database
 * schema, … Its `kind` decides which deployer handles it; the remaining fields are
 * settings for that deployer (e.g. `dockerfile` for a container service).
 */
export interface ElementDefinition {
  name: string;
  kind: string;
  [setting: string]: unknown;
}

/** A deployment target (dev, prod, …) and everything needed to provision and deploy it. */
export interface Environment {
  name: string;
  /**
   * Which tool implements each adapter, e.g. `{ "provisioner": "terraform", "containerRegistry": "ecr" }`.
   * Read by the composition root only.
   */
  adapters: Record<string, string>;
  /** Deployed in this order in every stage, e.g. migrations before the services that need them. */
  elements: ElementDefinition[];
}

/** Reads a required string setting of an element, with a clear error when it's missing. */
export function elementSetting(element: ElementDefinition, key: string): string {
  const value = element[key];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Element "${element.name}" needs a "${key}" setting`);
  }
  return value;
}
