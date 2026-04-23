import { ipcMain, dialog, app } from "electron";
import { getDb, setDbPath, getDbPath, all, run } from "../db";
import path from "path";

export function registerSettingsHandlers() {
  ipcMain.handle("settings:get-db-path", () => getDbPath());

  ipcMain.handle("settings:choose-db-path", async () => {
    const result = await dialog.showOpenDialog({
      title: "Select database folder",
      properties: ["openDirectory"],
    });
    if (result.canceled || !result.filePaths[0]) return { ok: false };
    const newPath = path.join(result.filePaths[0], "workmedix.db");
    setDbPath(newPath);
    return { ok: true, path: newPath };
  });

  ipcMain.handle("settings:get-all", async () => {
    const db = await getDb();
    const rows = all(db, "SELECT key, value FROM settings") as Array<{ key: string; value: string }>;
    return Object.fromEntries(rows.map(r => [r.key, r.value]));
  });

  ipcMain.handle("settings:set", async (_e, key: string, value: string) => {
    const db = await getDb();
    run(db, "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)", [key, value]);
    return { ok: true };
  });

  ipcMain.handle("settings:get-app-version", () => app.getVersion());
}
