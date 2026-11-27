import type { CommandRunner, RunResult } from '../../../shared/command-runner';
import { DockerImageBuilder } from './docker-image-builder';

describe('DockerImageBuilder', () => {
  it('builds from the workspace root with the given tag', async () => {
    const calls: string[][] = [];
    const runner = {
      run: async (_command: string, args: string[]): Promise<RunResult> => {
        calls.push(args);
        return { exitCode: 0, stdout: '' };
      },
    };

    await new DockerImageBuilder(runner as unknown as CommandRunner, '/repo').build(
      'apps/api/Dockerfile',
      'api:1.4.0',
    );

    expect(calls).toEqual([['build', '-f', '/repo/apps/api/Dockerfile', '-t', 'api:1.4.0', '/repo']]);
  });
});
