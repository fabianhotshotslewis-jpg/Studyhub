const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('shDesktop', {
  // download a PDF from another site (no browser cross-site block in the desktop app)
  fetchBytes: (url) => ipcRenderer.invoke('net:bytes', String(url)),
  updateNow: () => ipcRenderer.invoke('app:updateNow')
});
