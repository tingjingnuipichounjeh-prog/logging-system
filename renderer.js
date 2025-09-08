// renderer.js

const logContainer = document.getElementById("log-container");
const messageInput = document.getElementById("message");
const levelSelect = document.getElementById("level");
const logButton = document.getElementById("log-btn");
const clearLogsButton = document.getElementById("clear-logs");
const exportLogsButton = document.getElementById("export-logs");
const filterButtons = document.querySelectorAll(".filter-btn");

// Store logs in memory for filtering and exporting
let allLogs = [];
let currentFilter = "all";

// When user clicks "Add Log"
logButton.addEventListener("click", () => {
  const level = levelSelect.value;
  const message = messageInput.value || "No message provided";

  window.loggerAPI.addLog(level, message);
  messageInput.value = ""; // Clear input
  messageInput.focus(); // Focus back on input for quick entry
});

// Allow pressing Enter to submit log
messageInput.addEventListener("keypress", (event) => {
  if (event.key === "Enter") {
    logButton.click();
  }
});

// Listen for new logs from main process
window.loggerAPI.onLogUpdate((logString) => {
  // Parse the log string to extract components
  const timestampMatch = logString.match(/\[(.*?)\]/);
  const levelMatch = logString.match(/\[([A-Z]+)\]/);
  
  if (timestampMatch && levelMatch) {
    const timestamp = timestampMatch[1];
    const level = levelMatch[1].toLowerCase();
    const message = logString.substring(logString.indexOf(levelMatch[0]) + levelMatch[0].length).trim();
    
    // Store the parsed log
    const logEntry = { timestamp, level, message, raw: logString };
    allLogs.push(logEntry);
    
    // Only render if it matches the current filter
    if (currentFilter === "all" || currentFilter === level) {
      renderLogEntry(logEntry);
    }
  } else {
    // Fallback for logs that don't match the expected format
    const logEntry = { 
      timestamp: new Date().toISOString(), 
      level: "info", 
      message: logString.trim(),
      raw: logString 
    };
    allLogs.push(logEntry);
    
    if (currentFilter === "all" || currentFilter === "info") {
      renderLogEntry(logEntry);
    }
  }
});

// Render a single log entry with proper formatting
function renderLogEntry(logEntry) {
  const logEntryElement = document.createElement("div");
  logEntryElement.className = `log-entry ${logEntry.level}`;
  logEntryElement.dataset.level = logEntry.level;
  
  const timestampSpan = document.createElement("span");
  timestampSpan.className = "timestamp";
  timestampSpan.textContent = formatTimestamp(logEntry.timestamp);
  
  const levelBadge = document.createElement("span");
  levelBadge.className = `level-badge ${logEntry.level}`;
  levelBadge.textContent = logEntry.level.toUpperCase();
  
  const messageSpan = document.createElement("span");
  messageSpan.className = "log-message";
  messageSpan.textContent = logEntry.message;
  
  logEntryElement.appendChild(timestampSpan);
  logEntryElement.appendChild(levelBadge);
  logEntryElement.appendChild(messageSpan);
  
  logContainer.appendChild(logEntryElement);
  
  // Auto scroll to bottom
  logContainer.scrollTop = logContainer.scrollHeight;
}

// Format timestamp to be more readable
function formatTimestamp(isoString) {
  const date = new Date(isoString);
  return date.toLocaleTimeString() + '.' + date.getMilliseconds().toString().padStart(3, '0');
}

// Filter logs by level
filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    // Update active button
    filterButtons.forEach(btn => btn.classList.remove("active"));
    button.classList.add("active");
    
    // Set current filter
    currentFilter = button.dataset.level;
    
    // Clear and re-render logs
    logContainer.innerHTML = "";
    
    // Filter and render logs
    allLogs.forEach(log => {
      if (currentFilter === "all" || log.level === currentFilter) {
        renderLogEntry(log);
      }
    });
  });
});

// Clear logs
clearLogsButton.addEventListener("click", () => {
  if (confirm("Are you sure you want to clear all logs?")) {
    logContainer.innerHTML = "";
    allLogs = [];
    window.loggerAPI.clearLogs();
  }
});

// Export logs
exportLogsButton.addEventListener("click", () => {
  // Filter logs based on current filter
  const logsToExport = currentFilter === "all" 
    ? allLogs 
    : allLogs.filter(log => log.level === currentFilter);
  
  // Create CSV content
  let csvContent = "Timestamp,Level,Message\n";
  logsToExport.forEach(log => {
    // Escape quotes in the message
    const escapedMessage = log.message.replace(/"/g, '""');
    csvContent += `"${log.timestamp}","${log.level.toUpperCase()}","${escapedMessage}"\n`;
  });
  
  // Create a blob and download link
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `logs_${new Date().toISOString().replace(/:/g, '-')}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
});

