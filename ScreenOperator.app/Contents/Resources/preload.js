// Preload script for Screen Operator macOS App
// Exposes essential Electron APIs to the renderer process safely

const { contextBridge, ipcRenderer } = require('electron');

// Expose protected APIs to the renderer process
contextBridge.exposeInMainWorld('electron, {
  // IPC communication
  send: (channel, ...args) => {
    const validChannels = ['speak', 'listen', 'pause', 'stop', 'toggle-captions', 'set-objective', 'get-state'];
    if (validChannels.includes(channel)) {
      ipcRenderer.send(channel, ...args);
    }
  },
  // Receive from main process
  on: (channel, func) => {
    const validChannels = ['speak-response', 'listen-response', 'error', 'state-update'];
    if (validChannels.includes(channel)) {
      ipcRenderer.on(channel, (event, ...args) => func(...args));
    }
  }
});
