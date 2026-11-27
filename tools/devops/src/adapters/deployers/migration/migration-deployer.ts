import type { BuildContext, ElementDefinition, ElementDeployer, StageContext } from '../../../core';
import type { CommandRunner } from '../../../shared/command-runner';

/**
 * Applies database migrations (kind `migration`).
 *
 * Settings: `command` — the command to run from the workspace root, as a list,
 * e.g. `["pnpm", "nx", "run", "models:migrations:run"]`. It reads the database
 * connection from the environment variables of this process.
 *
 * - Build and Release: nothing; migrations ship with the code.
 * - Run: runs the command. List the migration before the services that need it.
 */
export class MigrationDeployer implements ElementDeployer {
  constructor(
    private readonly runner: CommandRunner,
    private readonly workspaceRoot: string,
  ) {}

  async build(_element: ElementDefinition, _context: BuildContext): Promise<void> {
    // Nothing to build.
  }

  async release(_element: ElementDefinition, _context: StageContext): Promise<void> {
    // Nothing to store.
  }

  async run(element: ElementDefinition, _context: StageContext): Promise<void> {
    const [command, ...args] = commandOf(element);
    await this.runner.run(command, args, { cwd: this.workspaceRoot });
  }
}

function commandOf(element: ElementDefinition): string[] {
  const command = element['command'];
  if (
    !Array.isArray(command) ||
    command.length === 0 ||
    !command.every((part) => typeof part === 'string' && part !== '')
  ) {
    throw new Error(`Element "${element.name}" needs a "command" setting: a non-empty list of strings`);
  }
  return command as string[];
}
