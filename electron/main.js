const { app, BrowserWindow, ipcMain, shell, systemPreferences } = require('electron');
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

const PRIVACY_SETTINGS_URLS = {
  accessibility: 'x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility',
  'screen-recording': 'x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture',
  microphone: 'x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone',
  automation: 'x-apple.systempreferences:com.apple.preference.security?Privacy_Automation',
};

function mediaPermissionState(permission) {
  const status = systemPreferences.getMediaAccessStatus(permission);
  if (status === 'granted') return 'allowed';
  if (status === 'denied' || status === 'restricted') return 'not-allowed';
  return 'unknown';
}

async function getAutomationPermissionState(checkAutomation) {
  if (!checkAutomation) return 'unknown';

  try {
    await execFileAsync('/usr/bin/osascript', [
      '-e',
      'tell application "System Events" to count processes',
    ], { timeout: 5000 });
    return 'allowed';
  } catch (error) {
    const detail = `${error.stderr || ''} ${error.message || ''}`;
    if (detail.includes('-1743') || /not authorized/i.test(detail)) {
      return 'not-allowed';
    }
    return 'unknown';
  }
}

async function getPermissionStatuses(checkAutomation = false) {
  if (process.platform !== 'darwin') {
    return {
      accessibility: 'unknown',
      'screen-recording': 'unknown',
      microphone: 'unknown',
      automation: 'unknown',
    };
  }

  return {
    accessibility: systemPreferences.isTrustedAccessibilityClient(false)
      ? 'allowed'
      : 'not-allowed',
    'screen-recording': mediaPermissionState('screen'),
    microphone: mediaPermissionState('microphone'),
    automation: await getAutomationPermissionState(checkAutomation),
  };
}

ipcMain.handle('get-permission-statuses', (_event, checkAutomation) =>
  getPermissionStatuses(Boolean(checkAutomation))
);

ipcMain.handle('request-system-permission', async (_event, permission) => {
  if (process.platform !== 'darwin') {
    throw new Error('macOS System Settings are only available on macOS.');
  }

  if (!Object.hasOwn(PRIVACY_SETTINGS_URLS, permission)) {
    throw new Error('Unsupported macOS permission.');
  }

  if (permission === 'accessibility') {
    const allowed = systemPreferences.isTrustedAccessibilityClient(true);
    if (!allowed) await shell.openExternal(PRIVACY_SETTINGS_URLS.accessibility);
  } else if (permission === 'microphone') {
    const allowed = await systemPreferences.askForMediaAccess('microphone');
    if (!allowed) await shell.openExternal(PRIVACY_SETTINGS_URLS.microphone);
  } else {
    await shell.openExternal(PRIVACY_SETTINGS_URLS[permission]);
  }

  return getPermissionStatuses(permission === 'automation');
});

// Handle creating/removing platform-specific window objects
function createWindow () {
  const mainWindow = new BrowserWindow({
    width: 1380,
    height: 900,
    minWidth: 960,
    minHeight: 680,
    title: 'Screen Operator',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 18, y: 17 },
    vibrancy: 'under-window',
    backgroundColor: '#111214',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false
    }
  });

  // Load the index.html from the Next.js standalone build
  const nextDistPath = path.join(__dirname, '..', '..', '.next', 'standalone', 'server.js');
  
  // Try to load the Next.js app, fall back to error page if not built
  if (fs.existsSync(nextDistPath)) {
    mainWindow.loadURL('http://localhost:3000');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', '..', 'build', 'index.html'));
  }
  
  // Open the DevTools automatically (can be removed for production)
  // mainWindow.webContents.openDevTools();
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
