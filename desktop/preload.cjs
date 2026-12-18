const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("lab", {
  request: (op, options) => ipcRenderer.invoke("lab", op, options),
});
