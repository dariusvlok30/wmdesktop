import { ipcMain } from "electron";
import { getDb, all, one, run } from "../db";
import { randomUUID } from "crypto";

export function registerSessionHandlers() {
  ipcMain.handle("sessions:list", async () => {
    const db = await getDb();
    return all(db, `
      SELECT s.*, c.name as company_name,
             COUNT(DISTINCT a.id) as worker_count,
             COUNT(DISTINCT fc.id) as cert_count
      FROM sessions s
      LEFT JOIN companies c ON c.id = s.company_id
      LEFT JOIN appointments a ON a.session_id = s.id
      LEFT JOIN fitness_certificates fc ON fc.session_id = s.id
      GROUP BY s.id ORDER BY s.session_date DESC
    `);
  });

  ipcMain.handle("sessions:get", async (_e, id: string) => {
    const db = await getDb();
    return one(db, `
      SELECT s.*, c.name as company_name, c.address as company_address
      FROM sessions s LEFT JOIN companies c ON c.id = s.company_id WHERE s.id = ?
    `, [id]);
  });

  ipcMain.handle("sessions:create", async (_e, data: Record<string, unknown>) => {
    const db = await getDb();
    const id = randomUUID();
    run(db, `INSERT INTO sessions (id, company_id, session_date, location, nurse_name, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, data.company_id, data.session_date, data.location ?? null, data.nurse_name ?? null, data.status ?? "scheduled", data.notes ?? null]);
    return one(db, "SELECT * FROM sessions WHERE id = ?", [id]);
  });

  ipcMain.handle("sessions:update", async (_e, id: string, data: Record<string, unknown>) => {
    const db = await getDb();
    const fields = ["status","location","nurse_name","notes","session_date"];
    const set = fields.map(f => `${f} = ?`).join(", ");
    run(db, `UPDATE sessions SET ${set} WHERE id = ?`, [...fields.map(f => data[f] ?? null), id]);
    return one(db, "SELECT * FROM sessions WHERE id = ?", [id]);
  });

  ipcMain.handle("sessions:appointments", async (_e, sessionId: string) => {
    const db = await getDb();
    return all(db, `
      SELECT a.id, a.status, a.worker_id,
             w.first_name, w.last_name, w.id_number, w.occupation, w.department,
             fc.fitness_status, fc.id as cert_id,
             (SELECT GROUP_CONCAT(test_type) FROM screening_results WHERE appointment_id = a.id AND status IS NOT NULL) as completed_tests
      FROM appointments a
      JOIN workers w ON w.id = a.worker_id
      LEFT JOIN fitness_certificates fc ON fc.appointment_id = a.id
      WHERE a.session_id = ?
      ORDER BY w.last_name, w.first_name
    `, [sessionId]);
  });

  ipcMain.handle("sessions:add-worker", async (_e, sessionId: string, workerId: string, companyId: string) => {
    const db = await getDb();
    const existing = one(db, "SELECT id FROM appointments WHERE session_id = ? AND worker_id = ?", [sessionId, workerId]);
    if (existing) return existing;
    const id = randomUUID();
    run(db, `INSERT INTO appointments (id, session_id, worker_id, company_id, status) VALUES (?, ?, ?, ?, 'waiting')`,
      [id, sessionId, workerId, companyId]);
    return one(db, "SELECT * FROM appointments WHERE id = ?", [id]);
  });

  ipcMain.handle("sessions:remove-worker", async (_e, appointmentId: string) => {
    const db = await getDb();
    run(db, "DELETE FROM screening_results WHERE appointment_id = ?", [appointmentId]);
    run(db, "DELETE FROM appointments WHERE id = ?", [appointmentId]);
    return { ok: true };
  });

  ipcMain.handle("appointments:update-status", async (_e, appointmentId: string, status: string) => {
    const db = await getDb();
    run(db, "UPDATE appointments SET status = ? WHERE id = ?", [status, appointmentId]);
    return { ok: true };
  });
}
