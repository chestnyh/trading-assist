import { ECRClient, GetAuthorizationTokenCommand } from '@aws-sdk/client-ecr';

import type { ContainerRegistryOutputs } from '../../../core';
import type { CommandRunner } from '../../../shared/command-runner';
import type { ImageRegistry } from './ports';

/** Creates an ECR client for a region; replaceable in tests. */
export type EcrClientFactory = (region: string) => Pick<ECRClient, 'send'>;

/**
 * Pushes images to Amazon ECR with the local Docker CLI.
 * AWS credentials come from the default chain (AWS_PROFILE, env vars, SSO, …).
 */
export class EcrImageRegistry implements ImageRegistry {
  private loggedInTo?: string;

  constructor(
    private readonly runner: CommandRunner,
    private readonly createClient: EcrClientFactory = (region) => new ECRClient({ region }),
  ) {}

  async push(localReference: string, remoteReference: string, registry: ContainerRegistryOutputs) {
    await this.login(registry.url);
    await this.runner.run('docker', ['tag', localReference, remoteReference]);
    await this.runner.run('docker', ['push', remoteReference]);
  }

  /** Logs Docker in to the registry once per run. */
  private async login(registryUrl: string): Promise<void> {
    if (this.loggedInTo === registryUrl) {
      return;
    }

    const response = await this.createClient(regionOf(registryUrl)).send(
      new GetAuthorizationTokenCommand({}),
    );
    const token = response.authorizationData?.[0]?.authorizationToken;
    if (!token) {
      throw new Error('ECR returned no authorization token');
    }
    // The token is base64 of "AWS:<password>".
    const password = Buffer.from(token, 'base64').toString().split(':')[1];

    await this.runner.run('docker', ['login', '--username', 'AWS', '--password-stdin', registryUrl], {
      input: password,
    });
    this.loggedInTo = registryUrl;
  }
}

/** `<account>.dkr.ecr.<region>.amazonaws.com` → `<region>`. */
function regionOf(registryUrl: string): string {
  const match = /\.dkr\.ecr\.([a-z0-9-]+)\.amazonaws\.com/.exec(registryUrl);
  if (!match) {
    throw new Error(`Not an ECR registry URL: ${registryUrl}`);
  }
  return match[1];
}
