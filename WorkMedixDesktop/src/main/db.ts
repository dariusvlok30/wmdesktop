import { app } from "electron";
import path from "path";
import fs from "fs";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const initSqlJs = require("sql.js");

type SqlJsDatabase = {
  run: (sql: string, params?: unknown[]) => void;
  exec: (sql: string) => Array<{ columns: string[]; values: unknown[][] }>;
  prepare: (sql: string) => {
    bind: (params: unknown[]) => void;
    step: () => boolean;
    getAsObject: () => Record<string, unknown>;
    free: () => void;
  };
  export: () => Uint8Array;
  close: () => void;
};

let _db: SqlJsDatabase | null = null;
let _dbPath = "";

export function getDbPath(): string {
  if (_dbPath) return _dbPath;
  const settingsPath = path.join(app.getPath("userData"), "wm-settings.json");
  try {
    const s = JSON.parse(fs.readFileSync(settingsPath, "utf-8"));
    _dbPath = s.dbPath || defaultDbPath();
  } catch {
    _dbPath = defaultDbPath();
  }
  return _dbPath;
}

function defaultDbPath() {
  const dir = path.join(app.getPath("userData"));
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, "workmedix.db");
}

export async function getDb(): Promise<SqlJsDatabase> {
  if (_db) return _db;

  const wasmPath = app.isPackaged
    ? path.join(process.resourcesPath, "sql-wasm.wasm")
    : path.join(__dirname, "../../node_modules/sql.js/dist/sql-wasm.wasm");

  const SQL = await initSqlJs({ locateFile: () => wasmPath });
  const dbPath = getDbPath();

  if (fs.existsSync(dbPath)) {
    const data = fs.readFileSync(dbPath);
    _db = new SQL.Database(data);
  } else {
    _db = new SQL.Database();
  }

  initSchema(_db!);
  save();
  return _db!;
}

export function save() {
  if (!_db) return;
  const data = _db.export();
  fs.writeFileSync(getDbPath(), Buffer.from(data));
}

export function setDbPath(newPath: string) {
  _dbPath = newPath;
  _db = null;
  const settingsPath = path.join(app.getPath("userData"), "wm-settings.json");
  let s: Record<string, unknown> = {};
  try { s = JSON.parse(fs.readFileSync(settingsPath, "utf-8")); } catch {}
  s.dbPath = newPath;
  fs.writeFileSync(settingsPath, JSON.stringify(s, null, 2));
}

// ── Helpers ───────────────────────────────────────────────────────────────────

export function all(db: SqlJsDatabase, sql: string, params: unknown[] = []): Record<string, unknown>[] {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows: Record<string, unknown>[] = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

export function one(db: SqlJsDatabase, sql: string, params: unknown[] = []): Record<string, unknown> | undefined {
  return all(db, sql, params)[0];
}

export function run(db: SqlJsDatabase, sql: string, params: unknown[] = []) {
  db.run(sql, params);
  save();
}

// ── Schema ────────────────────────────────────────────────────────────────────

function initSchema(db: SqlJsDatabase) {
  db.run(`PRAGMA foreign_keys = ON`);
  db.run(`
    CREATE TABLE IF NOT EXISTS companies (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      registration_number TEXT,
      industry TEXT,
      address TEXT,
      city TEXT,
      contact_name TEXT,
      contact_email TEXT,
      contact_phone TEXT,
      portal_notes TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS workers (
      id TEXT PRIMARY KEY,
      id_number TEXT UNIQUE NOT NULL,
      id_type TEXT DEFAULT 'sa_id',
      first_name TEXT NOT NULL,
      middle_name TEXT,
      last_name TEXT NOT NULL,
      date_of_birth TEXT,
      gender TEXT,
      occupation TEXT,
      department TEXT,
      division TEXT,
      noise_exposure INTEGER DEFAULT 0,
      next_exam_date TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      company_id TEXT REFERENCES companies(id),
      session_date TEXT NOT NULL,
      location TEXT,
      nurse_name TEXT,
      status TEXT DEFAULT 'scheduled',
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS appointments (
      id TEXT PRIMARY KEY,
      session_id TEXT REFERENCES sessions(id),
      worker_id TEXT REFERENCES workers(id),
      company_id TEXT REFERENCES companies(id),
      status TEXT DEFAULT 'waiting',
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS screening_results (
      id TEXT PRIMARY KEY,
      appointment_id TEXT REFERENCES appointments(id),
      test_type TEXT NOT NULL,
      status TEXT,
      data TEXT,
      notes TEXT,
      device_source TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(appointment_id, test_type)
    );
    CREATE TABLE IF NOT EXISTS fitness_certificates (
      id TEXT PRIMARY KEY,
      certificate_number TEXT UNIQUE,
      appointment_id TEXT REFERENCES appointments(id),
      worker_id TEXT REFERENCES workers(id),
      company_id TEXT REFERENCES companies(id),
      session_id TEXT REFERENCES sessions(id),
      fitness_status TEXT,
      valid_until TEXT,
      restrictions TEXT,
      remarks TEXT,
      nurse_name TEXT,
      nurse_signature TEXT,
      worker_signature TEXT,
      issued_at TEXT DEFAULT (datetime('now')),
      synced INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `);
}
