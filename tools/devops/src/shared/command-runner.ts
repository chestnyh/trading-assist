import { spawn } from 'node:child_process';

export interface RunOptions {
  cwd?: string;
  /** Written to the command's stdin, e.g. a password for `docker login --password-stdin`. */
  input?: string;
  /** Capture stdout and return it instead of printing it. */
  capture?: boolean;
  /** Exit codes that count as success. Default: `[0]`. */
  allowedExitCodes?: number[];
}

export interface RunResult {
  exitCode: number;
  stdout: string;
}

/**
 * Runs external commands (terraform, docker, …) with arguments passed as a list,
 * never through a shell, so values can't be interpreted as shell syntax.
 */
export class CommandRunner {
  run(command: string, args: string[], options: RunOptions = {}): Promise<RunResult> {
    const { cwd, input, capture = false, allowedExitCodes = [0] } = options;

    return new Promise((resolve, reject) => {
      const child = spawn(command, args, {
        cwd,
        stdio: [input === undefined ? 'inherit' : 'pipe', capture ? 'pipe' : 'inherit', 'inherit'],
      });

      let stdout = '';
      child.stdout?.on('data', (chunk: Buffer) => (stdout += chunk.toString()));
      child.on('error', reject);
      child.on('close', (exitCode) => {
        const code = exitCode ?? 1;
        if (allowedExitCodes.includes(code)) {
          resolve({ exitCode: code, stdout });
        } else {
          reject(new Error(`"${command} ${args[0] ?? ''}" exited with code ${code}`));
        }
      });

      if (input !== undefined) {
        child.stdin?.end(input);
      }
    });
  }
}
