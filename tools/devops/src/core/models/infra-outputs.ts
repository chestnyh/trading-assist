/** Where container images are stored. */
export interface ContainerRegistryOutputs {
  /** Registry host, e.g. `123456789012.dkr.ecr.eu-central-1.amazonaws.com`. */
  url: string;
  /** Repository URL per element name. */
  repositories: Record<string, string>;
}

/** Where a static site's files are stored and served from. */
export interface StaticSiteOutputs {
  bucket: string;
  distributionId: string;
}

/**
 * What the infrastructure provides to the deployment, whatever tool created it.
 *
 * This is the contract between provisioning and deployment: every provisioner
 * adapter returns it, and deployers read only this, never tool output. Sections
 * are optional because an environment may not have every kind of element; a
 * deployer that needs a missing section fails with a clear error.
 */
export interface InfraOutputs {
  containerRegistry?: ContainerRegistryOutputs;
  /** Per element name. */
  staticSites?: Record<string, StaticSiteOutputs>;
}

/**
 * Validates raw values against the {@link InfraOutputs} contract, so a provisioner
 * that returns a malformed output fails here instead of halfway through a deploy.
 */
export function parseInfraOutputs(raw: unknown): InfraOutputs {
  const outputs = asObject(raw, 'Infrastructure outputs');
  const result: InfraOutputs = {};

  if (outputs['containerRegistry'] !== undefined) {
    const registry = asObject(outputs['containerRegistry'], 'containerRegistry');
    result.containerRegistry = {
      url: asString(registry['url'], 'containerRegistry.url'),
      repositories: asStringMap(registry['repositories'], 'containerRegistry.repositories'),
    };
  }

  if (outputs['staticSites'] !== undefined) {
    const sites = asObject(outputs['staticSites'], 'staticSites');
    result.staticSites = {};
    for (const [name, value] of Object.entries(sites)) {
      const site = asObject(value, `staticSites.${name}`);
      result.staticSites[name] = {
        bucket: asString(site['bucket'], `staticSites.${name}.bucket`),
        distributionId: asString(site['distributionId'], `staticSites.${name}.distributionId`),
      };
    }
  }

  return result;
}

function asObject(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${path} must be an object`);
  }
  return value as Record<string, unknown>;
}

function asString(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${path} must be a non-empty string`);
  }
  return value;
}

function asStringMap(value: unknown, path: string): Record<string, string> {
  const map = asObject(value, path);
  for (const [key, entry] of Object.entries(map)) {
    asString(entry, `${path}.${key}`);
  }
  return map as Record<string, string>;
}
