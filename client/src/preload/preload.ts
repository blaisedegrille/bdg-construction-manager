import { contextBridge } from 'electron';

const PREFIX = '--bdg-api-origin=';
const apiOrigin = process.argv.find((arg) => arg.startsWith(PREFIX))?.slice(PREFIX.length);

contextBridge.exposeInMainWorld('bdg', { apiOrigin });
