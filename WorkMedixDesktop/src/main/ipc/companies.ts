import { ipcMain } from "electron";
import { getDb, all, one, run } from "../db";
import { randomUUID } from "crypto";

export function registerCompanyHandlers() {
  ipcMain.handle("companies:list", async () => {
    const db = await getDb();
    return all(db, `
      SELECT c.*, COUNT(DISTINCT s.id) as session_count
      FROM companies c
      LEFT JOIN sessions s ON s.company_id = c.id
      GROUP BY c.id ORDER BY c.name ASC
    `);
  });

  ipcMain.handle("companies:get", async (_e, id: string) => {
    const db = await getDb();
    return one(db, "SELECT * FROM companies WHERE id = ?", [id]);
  });

  ipcMain.handle("companies:create", async (_e, data: Record<string, unknown>) => {
    const db = await getDb();
    const id = randomUUID();
    run(db, `INSERT INTO companies (id, name, registration_number, industry, address, city, contact_name, contact_email, contact_phone)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, data.name, data.registration_number ?? null, data.industry ?? null, data.address ?? null,
       data.city ?? null, data.contact_name ?? null, data.contact_email ?? null, data.contact_phone ?? null]);
    return one(db, "SELECT * FROM companies WHERE id = ?", [id]);
  });

  ipcMain.handle("companies:update", async (_e, id: string, data: Record<string, unknown>) => {
    const db = await getDb();
    const fields = ["name","registration_number","industry","address","city","contact_name","contact_email","contact_phone"];
    const set = fields.map(f => `${f} = ?`).join(", ");
    run(db, `UPDATE companies SET ${set} WHERE id = ?`,
      [...fields.map(f => data[f] ?? null), id]);
    return one(db, "SELECT * FROM companies WHERE id = ?", [id]);
  });

  ipcMain.handle("companies:delete", async (_e, id: string) => {
    const db = await getDb();
    run(db, "DELETE FROM companies WHERE id = ?", [id]);
    return { ok: true };
  });
}
