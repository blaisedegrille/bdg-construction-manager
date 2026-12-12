import { mkdir, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../env.js';

/** Uploads land here first, on the same file system, so that storing is an atomic rename. */
export const incomingDir = path.join(env.DATA_DIR, 'incoming');

/** Paths are built from database ids only; the user's filename never reaches the disk. */
export const pathOf = (projectId: string, id: string) =>
  path.join(env.DATA_DIR, 'files', projectId, id);

export async function storeFile(incoming: string, projectId: string, id: string): Promise<void> {
  const target = pathOf(projectId, id);
  await mkdir(path.dirname(target), { recursive: true });
  await rename(incoming, target);
}

export const removeFile = (file: string) => rm(file, { force: true });
