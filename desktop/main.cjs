const { app, BrowserWindow, dialog, session, shell } = require('electron');
const { spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const path = require('node:path');
const readline = require('node:readline');

let apiProcess;
let shuttingDown = false;

function startApi(token) {
  return new Promise((resolve, reject) => {
    const executable = path.join(process.resourcesPath, 'api', 'stopwatch-api.exe');
    const frontend = path.join(process.resourcesPath, 'frontend');
    const child = spawn(executable, ['--port', '0', '--frontend', frontend], {
      env: { ...process.env, STOPWATCH_DESKTOP_TOKEN: token },
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    apiProcess = child;
    let ready = false;
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('The local data service did not start in time.'));
    }, 30000);

    child.stderr.on('data', (chunk) => {
      stderr = (stderr + chunk.toString()).slice(-4000);
    });
    readline.createInterface({ input: child.stdout }).on('line', (line) => {
      const match = /^DESKTOP_READY:(\d+)$/.exec(line);
      if (!ready && match) {
        ready = true;
        clearTimeout(timer);
        resolve(Number(match[1]));
      }
    });
    child.on('error', (error) => {
      clearTimeout(timer);
      if (!ready) reject(error);
      else if (!shuttingDown) dialog.showErrorBox('Local data service error', error.message);
    });
    child.on('exit', (code) => {
      clearTimeout(timer);
      if (!ready) reject(new Error(`The local data service exited (${code}).\n${stderr}`));
      else if (!shuttingDown) {
        dialog.showErrorBox('Local data service stopped', `The local data service exited (${code}). Restart the app.`);
      }
    });
  });
}

async function openWindow() {
  const token = randomBytes(32).toString('hex');
  const port = await startApi(token);
  const origin = `http://127.0.0.1:${port}`;

  session.defaultSession.webRequest.onBeforeSendHeaders(
    { urls: [`${origin}/*`] },
    (details, callback) => callback({
      requestHeaders: { ...details.requestHeaders, 'X-Stopwatch-Token': token },
    }),
  );
  session.defaultSession.setPermissionCheckHandler(() => false);
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
    if (
      permission !== 'media' ||
      !details.isMainFrame ||
      new URL(details.requestingUrl).origin !== origin ||
      webContents.getURL().startsWith(`${origin}/`) === false ||
      !details.mediaTypes?.includes('video') ||
      details.mediaTypes.includes('audio')
    ) {
      callback(false);
      return;
    }
    dialog.showMessageBox({
      type: 'question',
      title: 'Camera permission',
      message: 'Allow Stop and Watch to use your camera to scan a barcode?',
      buttons: ['Allow', 'Deny'],
      defaultId: 1,
      cancelId: 1,
    }).then(({ response }) => callback(response === 0)).catch((error) => {
      dialog.showErrorBox('Camera permission error', error.message);
      callback(false);
    });
  });

  const window = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 360,
    minHeight: 500,
    show: false,
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true },
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (new URL(url).origin !== origin) event.preventDefault();
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) {
      void shell.openExternal(url).catch((error) => {
        dialog.showErrorBox('Unable to open link', error.message);
      });
    }
    return { action: 'deny' };
  });
  window.once('ready-to-show', () => window.show());
  await window.loadURL(origin);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const window = BrowserWindow.getAllWindows()[0];
    if (window) {
      if (window.isMinimized()) window.restore();
      window.focus();
    }
  });
  app.whenReady().then(openWindow).catch((error) => {
    dialog.showErrorBox('Unable to start Stop and Watch', error.message);
    app.quit();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', () => {
    shuttingDown = true;
    if (apiProcess) apiProcess.kill();
  });
}
