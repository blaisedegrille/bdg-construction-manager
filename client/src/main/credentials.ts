import { app, ipcMain, safeStorage, type IpcMainInvokeEvent } from 'electron';
import { readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const file = () => path.join(app.getPath('userData'), 'credentials.bin');

/** On Linux without a keyring Electron falls back to a hard-coded key, which protects nothing. */
function canEncrypt(): boolean {
  return (
    safeStorage.isEncryptionAvailable() &&
    (process.platform !== 'linux' || safeStorage.getSelectedStorageBackend() !== 'basic_text')
  );
}

/** Keeps the session token encrypted by the operating system, tied to the API that issued it. */
export function registerCredentialIpc(apiOrigin: string, rendererOrigin: string) {
  const handle = (channel: string, handler: (argument: unknown) => Promise<unknown>) =>
    ipcMain.handle(channel, (event: IpcMainInvokeEvent, argument: unknown) => {
      const url = event.senderFrame?.url;
      if (!url?.startsWith(`${rendererOrigin}/`)) throw new Error('Unexpected IPC sender');
      return handler(argument);
    });

  handle('credentials:load', async () => {
    if (!canEncrypt()) return null;
    try {
      const saved = JSON.parse(safeStorage.decryptString(await readFile(file())));
      return saved.apiOrigin === apiOrigin && typeof saved.token === 'string' ? saved.token : null;
    } catch {
      // Missing, or unreadable after a keyring change: the user simply signs in again.
      return null;
    }
  });

  handle('credentials:save', async (token) => {
    if (typeof token !== 'string' || token.length > 4096) throw new Error('Invalid token');
    if (!canEncrypt()) return false;
    await writeFile(file(), safeStorage.encryptString(JSON.stringify({ apiOrigin, token })), {
      mode: 0o600,
    });
    return true;
  });

  handle('credentials:clear', () => rm(file(), { force: true }));
}
