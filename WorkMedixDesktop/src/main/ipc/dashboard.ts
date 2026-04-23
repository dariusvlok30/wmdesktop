import { ipcMain } from "electron";
import { getDb, all, one } from "../db";

export function registerDashboardHandlers() {
  ipcMain.handle("dashboard:stats", async () => {
    const db = await getDb();
    const today = new Date().toISOString().split("T")[0];

    const count = (sql: string, params: unknown[] = []) =>
      ((one(db, sql, params) ?? { n: 0 }) as { n: number }).n;

    return {
      totalWorkers:   count("SELECT COUNT(*) as n FROM workers"),
      totalCompanies: count("SELECT COUNT(*) as n FROM companies"),
      totalSessions:  count("SELECT COUNT(*) as n FROM sessions"),
      activeSessions: count("SELECT COUNT(*) as n FROM sessions WHERE status IN ('scheduled','in_progress')"),
      todayCerts:     count("SELECT COUNT(*) as n FROM fitness_certificates WHERE issued_at >= ?", [today]),
      totalCerts:     count("SELECT COUNT(*) as n FROM fitness_certificates"),
      recentSessions: all(db, `
        SELECT s.id, s.session_date, s.status, c.name as company_name,
               COUNT(DISTINCT a.id) as worker_count,
               COUNT(DISTINCT fc.id) as cert_count
        FROM sessions s
        LEFT JOIN companies c ON c.id = s.company_id
        LEFT JOIN appointments a ON a.session_id = s.id
        LEFT JOIN fitness_certificates fc ON fc.session_id = s.id
        GROUP BY s.id
        ORDER BY s.session_date DESC LIMIT 8
      `),
    };
  });
}
