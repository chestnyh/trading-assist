import { join } from 'node:path';

import type { CommandRunner } from '../../../shared/command-runner';
import type { ImageBuilder } from './ports';

/** Builds images with the local Docker CLI, using the workspace root as build context. */
export class DockerImageBuilder implements ImageBuilder {
  constructor(
    private readonly runner: CommandRunner,
    private readonly workspaceRoot: string,
  ) {}

  async build(dockerfile: string, localReference: string): Promise<void> {
    await this.runner.run('docker', [
      'build',
      '-f',
      join(this.workspaceRoot, dockerfile),
      '-t',
      localReference,
      this.workspaceRoot,
    ]);
  }
}
