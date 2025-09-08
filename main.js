
// main.js
const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("path");
const fs = require("fs");

let mainWindow;

// Ensure logs folder exists
const logDir = path.join(__dirname, "logs");
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir);
}
const logFile = path.join(logDir, "app.log");

// Helper function to write logs
function writeLog(level, message) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}\n`;

  // Save to file
  fs.appendFileSync(logFile, logMessage);

  // Send log to renderer (UI)
  if (mainWindow) {
    mainWindow.webContents.send("log-updated", logMessage);
  }
}

// Helper function to clear logs
function clearLogs() {
  try {
    // Clear the log file
    fs.writeFileSync(logFile, "");
    return true;
  } catch (error) {
    console.error("Error clearing logs:", error);
    return false;
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    },
  });

  mainWindow.loadFile("index.html");
  
  // Load existing logs when the app starts
  loadExistingLogs();
}

// Load existing logs from file
function loadExistingLogs() {
  try {
    if (fs.existsSync(logFile)) {
      const logs = fs.readFileSync(logFile, 'utf8').split('\n');
      
      // Send each log line to the renderer
      logs.forEach(log => {
        if (log.trim()) {
          mainWindow.webContents.send("log-updated", log);
        }
      });
    }
  } catch (error) {
    console.error("Error loading existing logs:", error);
    // Create a new error log
    writeLog("error", `Failed to load existing logs: ${error.message}`);
  }
}

// Handle log requests from renderer
ipcMain.on("add-log", (event, { level, message }) => {
  writeLog(level, message);
});

// Handle clear logs request from renderer
ipcMain.on("clear-logs", (event) => {
  const success = clearLogs();
  
  if (!success) {
    dialog.showErrorBox(
      "Error Clearing Logs", 
      "There was a problem clearing the log file. Please check permissions."
    );
  }
});

app.on("ready", createWindow);

// Quit when all windows are closed
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
