// Preload script for Screen Operator macOS App
// Exposes essential Electron APIs to the renderer process safely

const { contextBridge, ipcRenderer } = require('electron');

// Expose protected APIs to the renderer process
contextBridge.exposeInMainWorld('electron, {
  // macOS system functions
  openSettings: () => ipcRenderer.invoke('open-settings'),
  getSystemMetrics: () => ipcRenderer.invoke('get-system-metrics'),
  
  // IPC communication with main process
  send: (channel, ...args) => {
    const validChannels = ['speak', 'listen', 'pause', 'stop', 'toggle-captions', 'set-objective', 'set-permission-status'];
    if (validChannels.includes(channel)) {
      ipcRenderer.send(channel, ...args);
    }
  },
  // Receive messages from the main process
  on: (channel, func) => {
    const validChannels = ['speak-response', 'listen-response', 'error'];
    if (validChannels.includes(channel)) {
      // Functional
      ipcRenderer.on(channel, (event, ...args) => func(...args));
    }
  }
});