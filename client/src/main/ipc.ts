import { ipcMain } from 'electron';

/** Creates a registrar whose handlers answer only to the app's own pages. */
export const ipcFor =
  (rendererOrigin: string) =>
  (channel: string, handler: (argument: unknown) => Promise<unknown>) =>
    ipcMain.handle(channel, (event, argument: unknown) => {
      if (!event.senderFrame?.url.startsWith(`${rendererOrigin}/`)) {
        throw new Error('Unexpected IPC sender');
      }
      return handler(argument);
    });
