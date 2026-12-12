import { contextBridge, ipcRenderer } from 'electron';

const PREFIX = '--bdg-api-origin=';
const apiOrigin = process.argv.find((arg) => arg.startsWith(PREFIX))?.slice(PREFIX.length);

contextBridge.exposeInMainWorld('bdg', {
  apiOrigin,
  credentials: {
    load: () => ipcRenderer.invoke('credentials:load'),
    save: (token: string) => ipcRenderer.invoke('credentials:save', token),
    clear: () => ipcRenderer.invoke('credentials:clear'),
  },
  openDocument: (filename: string, content: ArrayBuffer) =>
    ipcRenderer.invoke('documents:open', { filename, content }),
});
