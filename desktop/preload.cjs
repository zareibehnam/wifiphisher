const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("lab", {
  training: process.argv.includes("--start-awareness"),
  startLink: process.argv.includes("--start-link"),
  request: (op, options) => ipcRenderer.invoke("lab", op, options),
});
