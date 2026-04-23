import { ipcMain } from "electron";
import { getDb, all, one, run } from "../db";
import { randomUUID } from "crypto";

export function registerWorkerHandlers() {
  ipcMain.handle("workers:list", async (_e, search?: string) => {
    const db = await getDb();
    if (search) {
      const q = `%${search}%`;
      return all(db, `SELECT * FROM workers WHERE first_name LIKE ? OR last_name LIKE ? OR id_number LIKE ? ORDER BY last_name, first_name LIMIT 100`, [q, q, q]);
    }
    return all(db, "SELECT * FROM workers ORDER BY last_name, first_name LIMIT 200");
  });

  ipcMain.handle("workers:get", async (_e, id: string) => {
    const db = await getDb();
    return one(db, "SELECT * FROM workers WHERE id = ?", [id]);
  });

  ipcMain.handle("workers:get-by-idnumber", async (_e, idNumber: string) => {
    const db = await getDb();
    return one(db, "SELECT * FROM workers WHERE id_number = ?", [idNumber]);
  });

  ipcMain.handle("workers:create", async (_e, data: Record<string, unknown>) => {
    const db = await getDb();
    const id = randomUUID();
    run(db, `INSERT INTO workers (id, id_number, id_type, first_name, middle_name, last_name, date_of_birth, gender, occupation, department, division, noise_exposure)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, data.id_number, data.id_type ?? "sa_id", data.first_name, data.middle_name ?? null,
       data.last_name, data.date_of_birth ?? null, data.gender ?? null, data.occupation ?? null,
       data.department ?? null, data.division ?? null, data.noise_exposure ?? 0]);
    return one(db, "SELECT * FROM workers WHERE id = ?", [id]);
  });

  ipcMain.handle("workers:update", async (_e, id: string, data: Record<string, unknown>) => {
    const db = await getDb();
    const fields = ["id_number","id_type","first_name","middle_name","last_name","date_of_birth","gender","occupation","department","division","noise_exposure"];
    const set = fields.map(f => `${f} = ?`).join(", ");
    run(db, `UPDATE workers SET ${set} WHERE id = ?`, [...fields.map(f => data[f] ?? null), id]);
    return one(db, "SELECT * FROM workers WHERE id = ?", [id]);
  });

  ipcMain.handle("workers:history", async (_e, workerId: string) => {
    const db = await getDb();
    return all(db, `
      SELECT fc.id, fc.certificate_number, fc.fitness_status, fc.valid_until, fc.issued_at, fc.restrictions, fc.remarks,
             s.session_date, c.name as company_name
      FROM fitness_certificates fc
      JOIN appointments a ON a.id = fc.appointment_id
      JOIN sessions s ON s.id = a.session_id
      JOIN companies c ON c.id = fc.company_id
      WHERE fc.worker_id = ? ORDER BY fc.issued_at DESC
    `, [workerId]);
  });
}
