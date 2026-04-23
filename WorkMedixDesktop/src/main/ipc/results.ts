import { ipcMain } from "electron";
import { getDb, all, one, run } from "../db";
import { randomUUID } from "crypto";

export function registerResultHandlers() {
  ipcMain.handle("results:get-all", async (_e, appointmentId: string) => {
    const db = await getDb();
    return all(db, "SELECT * FROM screening_results WHERE appointment_id = ? ORDER BY created_at", [appointmentId]);
  });

  ipcMain.handle("results:upsert", async (_e, appointmentId: string, testType: string, data: Record<string, unknown>) => {
    const db = await getDb();
    const existing = one(db, "SELECT id FROM screening_results WHERE appointment_id = ? AND test_type = ?", [appointmentId, testType]);
    const dataJson = data.data ? JSON.stringify(data.data) : null;

    if (existing) {
      run(db, `UPDATE screening_results SET status = ?, data = ?, notes = ?, device_source = ? WHERE id = ?`,
        [data.status ?? null, dataJson, data.notes ?? null, data.device_source ?? null, existing.id]);
      return one(db, "SELECT * FROM screening_results WHERE id = ?", [existing.id]);
    } else {
      const id = randomUUID();
      run(db, `INSERT INTO screening_results (id, appointment_id, test_type, status, data, notes, device_source) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, appointmentId, testType, data.status ?? null, dataJson, data.notes ?? null, data.device_source ?? null]);
      return one(db, "SELECT * FROM screening_results WHERE id = ?", [id]);
    }
  });
}
