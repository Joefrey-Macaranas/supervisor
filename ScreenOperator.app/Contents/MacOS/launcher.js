// Pure Node.js launcher for Screen Operator
// This creates a simple window using the system's web capabilities

const { app, BrowserWindow } = require('electron');

// Try to use a different approach - launch with open webview
const { spawn } = require('child_process');

// Try using the webview binary with arch translation
const webviewPath = require('path').join(__dirname, '..', 'Resources', 'webview-launcher');

