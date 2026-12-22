const { contextBridge, ipcRenderer } = require('electron');

document.documentElement.classList.add('screen-operator-native');

contextBridge.exposeInMainWorld('screenOperator', {
  getPermissionStatuses: (checkAutomation) =>
    ipcRenderer.invoke('get-permission-statuses', Boolean(checkAutomation)),
  requestSystemPermission: (permission) =>
    ipcRenderer.invoke('request-system-permission', permission),
});
