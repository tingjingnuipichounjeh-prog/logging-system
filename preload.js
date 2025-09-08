// preload.js
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("loggerAPI", {
  addLog: (level, message) => ipcRenderer.send("add-log", { level, message }),
  onLogUpdate: (callback) => ipcRenderer.on("log-updated", (event, log) => callback(log)),
  clearLogs: () => ipcRenderer.send("clear-logs")
});

