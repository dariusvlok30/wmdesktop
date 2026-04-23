import { app, BrowserWindow, shell, ipcMain } from "electron";
import { join } from "path";
import { registerCompanyHandlers } from "./ipc/companies";
import { registerWorkerHandlers } from "./ipc/workers";
import { registerSessionHandlers } from "./ipc/sessions";
import { registerResultHandlers } from "./ipc/results";
import { registerCertificateHandlers } from "./ipc/certificates";
import { registerSettingsHandlers } from "./ipc/settings";
import { registerDashboardHandlers } from "./ipc/dashboard";

const isDev = !app.isPackaged;

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: "#0a0a0a",
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      sandbox: false,
      contextIsolation: true,
      webSecurity: false,
    },
  });

  win.on("ready-to-show", () => {
    win.show();
    win.webContents.openDevTools({ mode: "undocked" });
  });

  // Forward renderer console messages to main process stdout for debugging
  win.webContents.on("console-message", (_e, _level, message, line, sourceId) => {
    console.log(`[renderer] ${message}  (${sourceId}:${line})`);
  });

  win.webContents.on("did-fail-load", (_e, errorCode, errorDesc, url) => {
    console.error(`[renderer] did-fail-load: ${errorCode} ${errorDesc} ${url}`);
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  // F12 opens DevTools in any mode
  win.webContents.on("before-input-event", (_e, input) => {
    if (input.key === "F12" && input.type === "keyDown") {
      win.webContents.toggleDevTools();
    }
  });

  if (isDev && process.env["ELECTRON_RENDERER_URL"]) {
    win.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    win.loadFile(join(__dirname, "../renderer/index.html"));
  }
}

app.whenReady().then(() => {
  app.setAppUserModelId("com.workmedix.desktop");

  try {
    registerDashboardHandlers();
    registerCompanyHandlers();
    registerWorkerHandlers();
    registerSessionHandlers();
    registerResultHandlers();
    registerCertificateHandlers();
    registerSettingsHandlers();
  } catch (err) {
    console.error("IPC handler registration failed:", err);
  }

  ipcMain.handle("devtools:open", () => {
    BrowserWindow.getFocusedWindow()?.webContents.openDevTools();
  });

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
