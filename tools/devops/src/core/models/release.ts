import type { Environment } from './environment';
import type { InfraOutputs } from './infra-outputs';

/** A versioned image stored in the registry. */
export interface AppImage {
  app: string;
  /** Full image reference, `<repository-url>:<version>`. */
  reference: string;
}

/**
 * A set of images, all with the same version, for one environment.
 * Once released it never changes; deploying another version means another release.
 */
export interface Release {
  environment: string;
  version: string;
  images: AppImage[];
}

/** The release of `version` in `env`: where each app's image lives in the registry. */
export function releaseOf(env: Environment, version: string, infra: InfraOutputs): Release {
  const images = env.apps.map((app) => {
    const repository = infra.repositories[app.name];
    if (!repository) {
      throw new Error(`No repository for app "${app.name}" in the infrastructure outputs`);
    }
    return { app: app.name, reference: `${repository}:${version}` };
  });
  return { environment: env.name, version, images };
}
