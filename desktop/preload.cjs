const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("lab", {
  builder: process.argv.includes("--start-builder"),
  designer: process.argv.includes("--start-designer"),
  training: process.argv.includes("--start-awareness"),
  startLink: process.argv.includes("--start-link"),
  request: (op, options) => ipcRenderer.invoke("lab", op, options),
});
