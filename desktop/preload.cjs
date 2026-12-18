const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("lab", {
  startLink: process.argv.includes("--start-link"),
  request: (op, options) => ipcRenderer.invoke("lab", op, options),
});
