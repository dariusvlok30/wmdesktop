import { ipcMain, BrowserWindow, dialog, shell } from "electron";
import { getDb, all, one, run } from "../db";
import { randomUUID } from "crypto";
import path from "path";
import fs from "fs";

async function nextCertNumber(): Promise<string> {
  const db = await getDb();
  const year = new Date().getFullYear();
  const last = one(db, `
    SELECT certificate_number FROM fitness_certificates
    WHERE certificate_number LIKE 'WM-${year}-%'
    ORDER BY certificate_number DESC LIMIT 1
  `);
  let seq = 1;
  if (last) {
    const parts = (last.certificate_number as string).split("-");
    seq = parseInt(parts[2], 10) + 1;
  }
  return `WM-${year}-${String(seq).padStart(5, "0")}`;
}

export function registerCertificateHandlers() {
  ipcMain.handle("certs:list", async (_e, workerId?: string) => {
    const db = await getDb();
    const where = workerId ? "WHERE fc.worker_id = ?" : "";
    const params = workerId ? [workerId] : [];
    return all(db, `
      SELECT fc.*, w.first_name, w.last_name, w.id_number, c.name as company_name, s.session_date
      FROM fitness_certificates fc
      JOIN workers w ON w.id = fc.worker_id
      JOIN companies c ON c.id = fc.company_id
      JOIN sessions s ON s.id = fc.session_id
      ${where}
      ORDER BY fc.issued_at DESC
    `, params);
  });

  ipcMain.handle("certs:get", async (_e, id: string) => {
    const db = await getDb();
    return one(db, `
      SELECT fc.*, w.first_name, w.middle_name, w.last_name, w.id_number, w.id_type,
             w.date_of_birth, w.gender, w.occupation, w.department, w.division, w.noise_exposure,
             c.name as company_name, c.address as company_address, c.registration_number,
             s.session_date, s.location as session_location, s.nurse_name
      FROM fitness_certificates fc
      JOIN workers w ON w.id = fc.worker_id
      JOIN companies c ON c.id = fc.company_id
      JOIN sessions s ON s.id = fc.session_id
      WHERE fc.id = ?
    `, [id]);
  });

  ipcMain.handle("certs:issue", async (_e, data: Record<string, unknown>) => {
    const db = await getDb();
    const id = randomUUID();
    const certificate_number = await nextCertNumber();
    run(db, `
      INSERT INTO fitness_certificates
        (id, certificate_number, appointment_id, worker_id, company_id, session_id,
         fitness_status, valid_until, restrictions, remarks, nurse_name, nurse_signature, worker_signature)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [id, certificate_number, data.appointment_id, data.worker_id, data.company_id, data.session_id,
        data.fitness_status ?? null, data.valid_until ?? null, data.restrictions ?? null,
        data.remarks ?? null, data.nurse_name ?? null, data.nurse_signature ?? null, data.worker_signature ?? null]);
    run(db, "UPDATE appointments SET status = 'completed' WHERE id = ?", [data.appointment_id]);
    return one(db, "SELECT * FROM fitness_certificates WHERE id = ?", [id]);
  });

  ipcMain.handle("certs:export-pdf", async (_e, certId: string, outputPath?: string) => {
    const db = await getDb();
    const cert = one(db, "SELECT * FROM fitness_certificates WHERE id = ?", [certId]);
    if (!cert) return { ok: false, error: "Certificate not found" };

    let savePath = outputPath;
    if (!savePath) {
      const result = await dialog.showSaveDialog({
        title: "Save Certificate of Fitness",
        defaultPath: `COF-${cert.certificate_number}.pdf`,
        filters: [{ name: "PDF", extensions: ["pdf"] }],
      });
      if (result.canceled || !result.filePath) return { ok: false, error: "Cancelled" };
      savePath = result.filePath;
    }

    const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
    await win.loadURL(`about:blank`);
    const pdfData = await win.webContents.printToPDF({ pageSize: "A4", printBackground: true });
    win.close();

    fs.writeFileSync(savePath!, pdfData);
    shell.showItemInFolder(savePath!);
    return { ok: true, path: savePath };
  });

  ipcMain.handle("certs:export-session-zip", async (_e, sessionId: string) => {
    const result = await dialog.showOpenDialog({
      title: "Select folder to save session PDFs",
      properties: ["openDirectory"],
    });
    if (result.canceled || !result.filePaths[0]) return { ok: false };
    const dir = result.filePaths[0];

    const db = await getDb();
    const certs = all(db, `
      SELECT fc.id, fc.certificate_number, w.last_name, w.first_name
      FROM fitness_certificates fc
      JOIN workers w ON w.id = fc.worker_id
      WHERE fc.session_id = ?
    `, [sessionId]) as Array<{ id: string; certificate_number: string; last_name: string; first_name: string }>;

    for (const cert of certs) {
      const filePath = path.join(dir, `COF-${cert.certificate_number}-${cert.last_name}-${cert.first_name}.pdf`);
      const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
      await win.loadURL(`about:blank`);
      const pdfData = await win.webContents.printToPDF({ pageSize: "A4", printBackground: true });
      win.close();
      fs.writeFileSync(filePath, pdfData);
    }

    shell.showItemInFolder(dir);
    return { ok: true, count: certs.length, dir };
  });
}
