import { acceptedExtension, MAX_FILE_BYTES } from '@bdg/contracts';
import { app, shell } from 'electron';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = () => path.join(app.getPath('temp'), `bdg-documents-${app.getPath('userData').split(path.sep).pop()}`);

/** Copies opened in an earlier run; a viewer may still use the current ones at exit. */
export const clearOpenedDocuments = () => rm(root(), { recursive: true, force: true });

/**
 * Opens a document in the system's default application. The renderer cannot pass a path, and the
 * type is checked here again, so a compromised renderer cannot launch a program.
 */
export async function openDocument(argument: unknown): Promise<boolean> {
  const { filename, content } = (argument ?? {}) as { filename?: unknown; content?: unknown };
  if (
    typeof filename !== 'string' ||
    path.basename(filename) !== filename ||
    !acceptedExtension(filename) ||
    !(content instanceof ArrayBuffer) ||
    content.byteLength > MAX_FILE_BYTES
  ) {
    throw new Error('Invalid document');
  }
  await mkdir(root(), { recursive: true, mode: 0o700 });
  const directory = await mkdtemp(path.join(root(), 'open-'));
  const file = path.join(directory, filename);
  // Read-only: edits to this temporary copy would be lost.
  await writeFile(file, new Uint8Array(content), { mode: 0o400 });
  return (await shell.openPath(file)) === '';
}
