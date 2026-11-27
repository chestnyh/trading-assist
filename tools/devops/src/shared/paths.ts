import { resolve } from 'node:path';

/** Root of the devops project (`tools/devops`). */
export const devopsRoot = resolve(__dirname, '..', '..');

/** Root of the monorepo; Dockerfile paths in the environment configs are relative to it. */
export const workspaceRoot = resolve(devopsRoot, '..', '..');
