import { useEffect, useState, useCallback } from "react";
import { ArrowLeft, UserPlus, Search, Loader2, Play, Download, X } from "lucide-react";
import type { Page } from "../App";
import { fmtDate } from "../lib/utils";

interface Appointment {
  id: string; status: string; worker_id: string;
  first_name: string; last_name: string; id_number: string;
  occupation: string; department: string;
  completed_tests: string | null; fitness_status: string | null; cert_id: string | null;
}

interface Session {
  id: string; session_date: string; status: string;
  company_name: string; company_id: string; location: string; nurse_name: string;
}

interface WorkerResult { id: string; first_name: string; last_name: string; id_number: string; }

const STATUS_DOT: Record<string, string> = {
  waiting:     "bg-[#333]",
  in_progress: "bg-amber-400",
  completed:   "bg-green-400",
};

const FITNESS_COLOR: Record<string, string> = {
  fit:                "text-green-400",
  fit_with_condition: "text-amber-400",
  temporarily_unfit:  "text-orange-400",
  unfit:              "text-red-400",
};

export default function SessionDetail({ id, nav }: { id: string; nav: (p: Page) => void }) {
  const [session, setSession] = useState<Session | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [addModal, setAddModal] = useState(false);
  const [workerSearch, setWorkerSearch] = useState("");
  const [workerResults, setWorkerResults] = useState<WorkerResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    const [s, a] = await Promise.all([window.api.getSession(id), window.api.getAppointments(id)]);
    setSession(s as Session);
    setAppointments(a as Appointment[]);
    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function searchWorkers() {
    if (!workerSearch.trim()) return;
    setSearching(true);
    const results = await window.api.listWorkers(workerSearch);
    setWorkerResults(results as WorkerResult[]);
    setSearching(false);
  }

  async function addWorker(worker: WorkerResult) {
    await window.api.addWorkerToSession(id, worker.id, session!.company_id);
    setAddModal(false);
    setWorkerSearch(""); setWorkerResults([]);
    load();
  }

  async function removeWorker(appointmentId: string) {
    if (!confirm("Remove this worker from the session?")) return;
    await window.api.removeWorkerFromSession(appointmentId);
    load();
  }

  async function exportAll() {
    setExporting(true);
    await window.api.exportSessionZip(id);
    setExporting(false);
  }

  async function markComplete() {
    await window.api.updateSession(id, { status: "completed" });
    load();
  }

  if (loading) return <div className="flex items-center justify-center h-full"><Loader2 className="w-5 h-5 text-[#555] animate-spin" /></div>;
  if (!session) return <div className="p-8 text-[#666]">Session not found.</div>;

  const totalWorkers = appointments.length;
  const completed = appointments.filter(a => a.fitness_status).length;

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => nav({ name: "sessions" })} className="text-[#555] hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1">
          <h1 className="text-[18px] font-semibold text-white">{session.company_name}</h1>
          <p className="text-[13px] text-[#555] mt-0.5">
            {fmtDate(session.session_date)} · {session.location || "No location"} · {session.nurse_name || "No nurse"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {completed > 0 && (
            <button onClick={exportAll} disabled={exporting} className="flex items-center gap-2 px-3 py-1.5 text-[13px] text-[#aaa] border border-[#2a2a2a] rounded-md hover:border-[#444] hover:text-white transition-colors disabled:opacity-50">
              <Download className="w-3.5 h-3.5" />{exporting ? "Exporting…" : `Export PDFs (${completed})`}
            </button>
          )}
          {session.status !== "completed" && completed === totalWorkers && totalWorkers > 0 && (
            <button onClick={markComplete} className="px-3 py-1.5 text-[13px] bg-green-500 text-white font-medium rounded-md hover:bg-green-400 transition-colors">
              Mark Complete
            </button>
          )}
          <button onClick={() => setAddModal(true)} className="flex items-center gap-2 px-3 py-1.5 text-[13px] bg-white text-black font-medium rounded-md hover:bg-[#e5e5e5] transition-colors">
            <UserPlus className="w-3.5 h-3.5" /> Add Worker
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="bg-[#111] border border-[#1a1a1a] rounded-xl px-5 py-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-[13px] text-white font-medium">Session Progress</p>
          <p className="text-[13px] text-[#555]">{completed} / {totalWorkers} screened</p>
        </div>
        <div className="h-1.5 bg-[#1a1a1a] rounded-full overflow-hidden">
          <div className="h-full bg-green-400 rounded-full transition-all duration-500" style={{ width: totalWorkers > 0 ? `${(completed / totalWorkers) * 100}%` : "0%" }} />
        </div>
      </div>

      {/* Worker list */}
      {appointments.length === 0 ? (
        <div className="bg-[#111] border border-[#1a1a1a] rounded-xl p-12 text-center">
          <p className="text-[13px] text-[#666]">No workers added yet. Add workers to begin screening.</p>
        </div>
      ) : (
        <div className="bg-[#111] border border-[#1a1a1a] rounded-xl overflow-hidden">
          {appointments.map((a, i) => {
            const tests = a.completed_tests ? a.completed_tests.split(",").filter(Boolean) : [];
            return (
              <div key={a.id} className={`flex items-center px-5 py-4 hover:bg-[#161616] transition-colors ${i > 0 ? "border-t border-[#1a1a1a]" : ""}`}>
                <div className={`w-2 h-2 rounded-full flex-shrink-0 mr-3 ${STATUS_DOT[a.status] ?? "bg-[#333]"}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-[13px] font-medium text-white">{a.first_name} {a.last_name}</p>
                    {a.fitness_status && (
                      <span className={`text-[11px] font-medium capitalize ${FITNESS_COLOR[a.fitness_status] ?? "text-[#777]"}`}>
                        {a.fitness_status.replace(/_/g, " ")}
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-[#555] mt-0.5">
                    {a.id_number} · {a.occupation || a.department || "—"}
                    {tests.length > 0 && ` · ${tests.length} test${tests.length !== 1 ? "s" : ""} done`}
                  </p>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <button
                    onClick={() => nav({ name: "clinic", sessionId: id, appointmentId: a.id })}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] text-[#aaa] border border-[#2a2a2a] rounded-md hover:border-[#444] hover:text-white transition-colors"
                  >
                    <Play className="w-3 h-3" />
                    {a.fitness_status ? "View / Edit" : "Screen"}
                  </button>
                  <button onClick={() => removeWorker(a.id)} className="p-1.5 text-[#444] hover:text-red-400 transition-colors">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add worker modal */}
      {addModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-[#111] border border-[#1f1f1f] rounded-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-white">Add Worker to Session</h2>
              <button onClick={() => { setAddModal(false); setWorkerSearch(""); setWorkerResults([]); }}>
                <X className="w-4 h-4 text-[#555] hover:text-white" />
              </button>
            </div>
            <div className="flex gap-2">
              <input
                value={workerSearch}
                onChange={e => setWorkerSearch(e.target.value)}
                onKeyDown={e => e.key === "Enter" && searchWorkers()}
                placeholder="Search name or ID number…"
                className="flex-1 bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white placeholder:text-[#444] focus:outline-none focus:border-[#333]"
              />
              <button onClick={searchWorkers} disabled={searching} className="px-3 py-2 text-[13px] text-[#aaa] border border-[#2a2a2a] rounded-md hover:border-[#444] hover:text-white transition-colors">
                {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              </button>
            </div>
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {workerResults.map(w => (
                <button key={w.id} onClick={() => addWorker(w)} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-[#161616] transition-colors text-left">
                  <div>
                    <p className="text-[13px] text-white">{w.first_name} {w.last_name}</p>
                    <p className="text-[11px] text-[#555]">{w.id_number}</p>
                  </div>
                </button>
              ))}
              {workerResults.length === 0 && workerSearch && !searching && (
                <p className="text-[13px] text-[#555] px-3 py-2">No results. Try a different search.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
