import { contextBridge, ipcRenderer } from "electron";

const api = {
  // Dashboard
  getDashboardStats: () => ipcRenderer.invoke("dashboard:stats"),

  // Companies
  listCompanies: () => ipcRenderer.invoke("companies:list"),
  getCompany: (id: string) => ipcRenderer.invoke("companies:get", id),
  createCompany: (data: Record<string, unknown>) => ipcRenderer.invoke("companies:create", data),
  updateCompany: (id: string, data: Record<string, unknown>) => ipcRenderer.invoke("companies:update", id, data),
  deleteCompany: (id: string) => ipcRenderer.invoke("companies:delete", id),

  // Workers
  listWorkers: (search?: string) => ipcRenderer.invoke("workers:list", search),
  getWorker: (id: string) => ipcRenderer.invoke("workers:get", id),
  getWorkerByIdNumber: (n: string) => ipcRenderer.invoke("workers:get-by-idnumber", n),
  createWorker: (data: Record<string, unknown>) => ipcRenderer.invoke("workers:create", data),
  updateWorker: (id: string, data: Record<string, unknown>) => ipcRenderer.invoke("workers:update", id, data),
  getWorkerHistory: (workerId: string) => ipcRenderer.invoke("workers:history", workerId),

  // Sessions
  listSessions: () => ipcRenderer.invoke("sessions:list"),
  getSession: (id: string) => ipcRenderer.invoke("sessions:get", id),
  createSession: (data: Record<string, unknown>) => ipcRenderer.invoke("sessions:create", data),
  updateSession: (id: string, data: Record<string, unknown>) => ipcRenderer.invoke("sessions:update", id, data),
  getAppointments: (sessionId: string) => ipcRenderer.invoke("sessions:appointments", sessionId),
  addWorkerToSession: (sessionId: string, workerId: string, companyId: string) => ipcRenderer.invoke("sessions:add-worker", sessionId, workerId, companyId),
  removeWorkerFromSession: (appointmentId: string) => ipcRenderer.invoke("sessions:remove-worker", appointmentId),
  updateAppointmentStatus: (appointmentId: string, status: string) => ipcRenderer.invoke("appointments:update-status", appointmentId, status),

  // Screening results
  getResults: (appointmentId: string) => ipcRenderer.invoke("results:get-all", appointmentId),
  upsertResult: (appointmentId: string, testType: string, data: Record<string, unknown>) => ipcRenderer.invoke("results:upsert", appointmentId, testType, data),

  // Certificates
  listCerts: (workerId?: string) => ipcRenderer.invoke("certs:list", workerId),
  getCert: (id: string) => ipcRenderer.invoke("certs:get", id),
  issueCert: (data: Record<string, unknown>) => ipcRenderer.invoke("certs:issue", data),
  exportCertPdf: (certId: string, outputPath?: string) => ipcRenderer.invoke("certs:export-pdf", certId, outputPath),
  exportSessionZip: (sessionId: string) => ipcRenderer.invoke("certs:export-session-zip", sessionId),

  // Settings
  getDbPath: () => ipcRenderer.invoke("settings:get-db-path"),
  chooseDbPath: () => ipcRenderer.invoke("settings:choose-db-path"),
  getAllSettings: () => ipcRenderer.invoke("settings:get-all"),
  setSetting: (key: string, value: string) => ipcRenderer.invoke("settings:set", key, value),
  getAppVersion: () => ipcRenderer.invoke("settings:get-app-version"),
};

contextBridge.exposeInMainWorld("api", api);

export type Api = typeof api;
