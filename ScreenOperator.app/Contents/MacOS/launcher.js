// Pure Node.js launcher for Screen Operator
// This creates a simple window using the system's web capabilities

const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

// Create the browser window
function createWindow () {
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    title: 'Screen Operator',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false
    }
  });

  // Load the Next.js app - try standalone build first, then dev server, then fallback
  const standaloneServer = path.join(__dirname, '..', '..', '.next', 'standalone', 'server.js');
  const packageJson = path.join(__dirname, '..', '..', '.next', 'standalone', 'package.json');
  
  if (fs.existsSync(standaloneServer)) {
    // Standalone mode - use the built server
    mainWindow.loadURL('http://localhost:3000');
    // Note: For standalone mode, you need to run "next start" first
  } else if (fs.existsSync(path.join(__dirname, '..', '..', 'dist', 'app', 'index.html'))) {
    // Classic dist mode
    mainWindow.loadFile(path.join(__dirname, '..', '..', 'dist', 'app', 'index.html'));
  } else {
    // Fallback: load a basic HTML page
    mainWindow.loadURL('data:text/html,<h1>Screen Operator</h1><p>App initializing...<br/>Run "npm run build" and "next start" to load the full app.</p>');
  }
}

// Create window when app is ready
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