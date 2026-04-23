import { useEffect, useState } from "react";
import { Stethoscope, Plus, Loader2, X, Save } from "lucide-react";
import type { Page } from "../App";
import { fmtDate } from "../lib/utils";

interface Session {
  id: string; session_date: string; status: string;
  company_name: string; company_id: string;
  location: string; nurse_name: string;
  worker_count: number; cert_count: number;
}

interface Company { id: string; name: string; }

const STATUS_COLOR: Record<string, string> = {
  scheduled:   "text-blue-400 bg-blue-400/10 border-blue-400/20",
  in_progress: "text-amber-400 bg-amber-400/10 border-amber-400/20",
  completed:   "text-green-400 bg-green-400/10 border-green-400/20",
  cancelled:   "text-red-400 bg-red-400/10 border-red-400/20",
};

export default function Sessions({ nav }: { nav: (p: Page) => void }) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ company_id: "", session_date: new Date().toISOString().split("T")[0], location: "", nurse_name: "" });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const [s, c] = await Promise.all([window.api.listSessions(), window.api.listCompanies()]);
    setSessions(s as Session[]);
    setCompanies(c as Company[]);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function create() {
    setSaving(true);
    const session = await window.api.createSession({ ...form, status: "scheduled" }) as Session;
    setSaving(false);
    setModal(false);
    nav({ name: "session", id: session.id });
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[18px] font-semibold text-white">Screening Sessions</h1>
          <p className="text-[13px] text-[#555] mt-0.5">{sessions.length} sessions</p>
        </div>
        <button onClick={() => setModal(true)} className="flex items-center gap-2 px-3 py-1.5 text-[13px] bg-white text-black font-medium rounded-md hover:bg-[#e5e5e5] transition-colors">
          <Plus className="w-3.5 h-3.5" /> New Session
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 text-[#555] animate-spin" /></div>
      ) : sessions.length === 0 ? (
        <div className="bg-[#111] border border-[#1a1a1a] rounded-xl p-12 text-center">
          <Stethoscope className="w-8 h-8 text-[#333] mx-auto mb-3" />
          <p className="text-[13px] text-[#666]">No sessions yet</p>
        </div>
      ) : (
        <div className="bg-[#111] border border-[#1a1a1a] rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#1a1a1a]">
                {["Date", "Company", "Location", "Workers", "Certs", "Status", ""].map(h => (
                  <th key={h} className="text-left text-[11px] text-[#555] font-medium px-4 py-2.5 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sessions.map(s => (
                <tr key={s.id} className="border-b border-[#161616] hover:bg-[#141414] transition-colors cursor-pointer" onClick={() => nav({ name: "session", id: s.id })}>
                  <td className="px-4 py-3 text-[13px] text-white font-medium">{fmtDate(s.session_date)}</td>
                  <td className="px-4 py-3 text-[13px] text-[#aaa]">{s.company_name ?? "—"}</td>
                  <td className="px-4 py-3 text-[13px] text-[#666]">{s.location || "—"}</td>
                  <td className="px-4 py-3 text-[13px] text-[#666]">{s.worker_count}</td>
                  <td className="px-4 py-3 text-[13px] text-[#666]">{s.cert_count}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border capitalize ${STATUS_COLOR[s.status] ?? "text-[#777] bg-[#1a1a1a] border-[#2a2a2a]"}`}>
                      {s.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-[12px] text-[#555]">Open →</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-[#111] border border-[#1f1f1f] rounded-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-white">New Screening Session</h2>
              <button onClick={() => setModal(false)}><X className="w-4 h-4 text-[#555] hover:text-white" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] text-[#555] mb-1 uppercase tracking-wide">Company *</label>
                <select value={form.company_id} onChange={e => setForm(f => ({ ...f, company_id: e.target.value }))} className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white focus:outline-none focus:border-[#333]">
                  <option value="">— Select company —</option>
                  {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#555] mb-1 uppercase tracking-wide">Session Date *</label>
                <input type="date" value={form.session_date} onChange={e => setForm(f => ({ ...f, session_date: e.target.value }))} className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white focus:outline-none focus:border-[#333]" />
              </div>
              <div>
                <label className="block text-[11px] text-[#555] mb-1 uppercase tracking-wide">Location / Site</label>
                <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="e.g. Plant A, Johannesburg" className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white placeholder:text-[#444] focus:outline-none focus:border-[#333]" />
              </div>
              <div>
                <label className="block text-[11px] text-[#555] mb-1 uppercase tracking-wide">Nurse / Clinician Name</label>
                <input value={form.nurse_name} onChange={e => setForm(f => ({ ...f, nurse_name: e.target.value }))} placeholder="Sr. N. Dlamini" className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white placeholder:text-[#444] focus:outline-none focus:border-[#333]" />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={create} disabled={!form.company_id || !form.session_date || saving} className="flex items-center gap-2 px-4 py-2 bg-white text-black text-[13px] font-medium rounded-md hover:bg-[#e5e5e5] disabled:opacity-40 transition-colors">
                <Save className="w-3.5 h-3.5" />{saving ? "Creating…" : "Create Session"}
              </button>
              <button onClick={() => setModal(false)} className="px-4 py-2 text-[13px] text-[#666] hover:text-white transition-colors">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
