import { app, BrowserWindow, net, protocol, session } from 'electron';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { registerCredentialIpc } from './credentials';
import { clearOpenedDocuments, openDocument } from './documents';
import { ipcFor } from './ipc';
import { buildCsp, parseApiOrigin } from './security';

declare const MAIN_WINDOW_VITE_DEV_SERVER_URL: string | undefined;
declare const MAIN_WINDOW_VITE_NAME: string;

const APP_ORIGIN = 'app://bdg';
const devServerUrl = MAIN_WINDOW_VITE_DEV_SERVER_URL;
const apiOrigin = parseApiOrigin(process.env.BDG_API_URL);
const csp = buildCsp(apiOrigin, devServerUrl);

// Date fields and other native controls follow the UI language.
app.commandLine.appendSwitch('lang', 'hu');
// Linux ignores the switch and reads the environment instead.
if (process.platform === 'linux') process.env.LANGUAGE = 'hu';

// A custom scheme gives the packaged app a real origin for CORS and CSP; file:// has none.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

function serveRenderer() {
  const root = path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}`);
  protocol.handle('app', async (request) => {
    const url = new URL(request.url);
    const file = path.join(root, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname));
    if (url.host !== 'bdg' || !file.startsWith(root + path.sep)) {
      return new Response('Not found', { status: 404 });
    }
    const response = await net.fetch(pathToFileURL(file).href);
    const headers = new Headers(response.headers);
    headers.set('Content-Security-Policy', csp);
    return new Response(response.body, { status: response.status, headers });
  });
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      additionalArguments: [`--bdg-api-origin=${apiOrigin}`],
    },
  });
  window.once('ready-to-show', () => window.show());
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event) => event.preventDefault());
  void window.loadURL(devServerUrl ?? `${APP_ORIGIN}/`);
}

void app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) =>
    callback(false),
  );

  if (devServerUrl) {
    session.defaultSession.webRequest.onHeadersReceived(
      { urls: [`${new URL(devServerUrl).origin}/*`] },
      ({ responseHeaders }, callback) =>
        callback({ responseHeaders: { ...responseHeaders, 'Content-Security-Policy': [csp] } }),
    );
  } else {
    serveRenderer();
  }

  const handle = ipcFor(devServerUrl ? new URL(devServerUrl).origin : APP_ORIGIN);
  registerCredentialIpc(apiOrigin, handle);
  handle('documents:open', openDocument);
  void clearOpenedDocuments();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
