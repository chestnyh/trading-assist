import type { Environment } from '../../../core';
import type { CommandRunner, RunOptions, RunResult } from '../../../shared/command-runner';
import { MigrationDeployer } from './migration-deployer';

const env: Environment = { name: 'dev', adapters: {}, elements: [] };
const context = { env, version: '1.4.0', infra: {} };

const create = () => {
  const calls: { command: string; args: string[]; cwd?: string }[] = [];
  const runner = {
    run: async (command: string, args: string[], options: RunOptions = {}): Promise<RunResult> => {
      calls.push({ command, args, cwd: options.cwd });
      return { exitCode: 0, stdout: '' };
    },
  };
  return { calls, deployer: new MigrationDeployer(runner as unknown as CommandRunner, '/repo') };
};

describe('MigrationDeployer', () => {
  const database = { name: 'database', kind: 'migration', command: ['pnpm', 'nx', 'run', 'models:migrations:run'] };

  it('does nothing on build and release', async () => {
    const { calls, deployer } = create();

    await deployer.build(database, context);
    await deployer.release(database, context);

    expect(calls).toEqual([]);
  });

  it('runs the migration command from the workspace root', async () => {
    const { calls, deployer } = create();

    await deployer.run(database, context);

    expect(calls).toEqual([
      { command: 'pnpm', args: ['nx', 'run', 'models:migrations:run'], cwd: '/repo' },
    ]);
  });

  it('needs a command', async () => {
    const { deployer } = create();

    await expect(deployer.run({ name: 'database', kind: 'migration' }, context)).rejects.toThrow(
      'needs a "command" setting',
    );
  });
});
