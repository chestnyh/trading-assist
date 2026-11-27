import { join } from 'node:path';

import { elementSetting } from '../../../core';
import type {
  BuildContext,
  ElementDefinition,
  ElementDeployer,
  StageContext,
  StaticSiteOutputs,
} from '../../../core';
import type { CommandRunner } from '../../../shared/command-runner';

/**
 * Deploys a frontend served as static files from S3 through CloudFront
 * (kind `static-site`), using the Nx and AWS CLIs.
 *
 * Settings: `project` — Nx project to build; `outputPath` — its build output,
 * relative to the workspace root.
 *
 * - Build: `nx build` for the environment. The build bakes in environment config
 *   (API URLs), so a site is built per environment.
 * - Release: uploads the files to `s3://<bucket>/releases/<version>/`; releases are kept.
 * - Run: copies that release to `s3://<bucket>/live/` (CloudFront's origin) and
 *   clears CloudFront's cache. Rollback copies an older release.
 */
export class StaticSiteDeployer implements ElementDeployer {
  constructor(
    private readonly runner: CommandRunner,
    private readonly workspaceRoot: string,
  ) {}

  async build(element: ElementDefinition, _context: BuildContext): Promise<void> {
    const project = elementSetting(element, 'project');
    await this.runner.run('pnpm', ['nx', 'run', `${project}:build`, '--configuration=production'], {
      cwd: this.workspaceRoot,
    });
  }

  async release(element: ElementDefinition, context: StageContext): Promise<void> {
    const site = siteOf(element, context);
    const outputPath = join(this.workspaceRoot, elementSetting(element, 'outputPath'));
    await this.runner.run('aws', ['s3', 'sync', outputPath, releaseUri(site, context.version), '--delete']);
  }

  async run(element: ElementDefinition, context: StageContext): Promise<void> {
    const site = siteOf(element, context);
    await this.runner.run('aws', [
      's3',
      'sync',
      releaseUri(site, context.version),
      `s3://${site.bucket}/live/`,
      '--delete',
    ]);
    await this.runner.run('aws', [
      'cloudfront',
      'create-invalidation',
      '--distribution-id',
      site.distributionId,
      '--paths',
      '/*',
    ]);
  }
}

function releaseUri(site: StaticSiteOutputs, version: string): string {
  return `s3://${site.bucket}/releases/${version}/`;
}

function siteOf(element: ElementDefinition, { infra }: StageContext): StaticSiteOutputs {
  const site = infra.staticSites?.[element.name];
  if (!site) {
    throw new Error(`No static site hosting for "${element.name}" in the infrastructure`);
  }
  return site;
}
