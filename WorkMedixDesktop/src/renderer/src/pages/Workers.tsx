import { useEffect, useState, useCallback } from "react";
import { Users, Plus, Search, Loader2, X, Save } from "lucide-react";
import type { Page } from "../App";
import { age, fmtDate } from "../lib/utils";

interface Worker {
  id: string; id_number: string; id_type: string;
  first_name: string; middle_name: string; last_name: string;
  date_of_birth: string; gender: string; occupation: string;
  department: string; division: string; noise_exposure: number;
  created_at: string;
}

const BLANK_WORKER = {
  id_number: "", id_type: "sa_id", first_name: "", middle_name: "",
  last_name: "", date_of_birth: "", gender: "", occupation: "",
  department: "", division: "", noise_exposure: 0,
};

export default function Workers({ nav: _nav }: { nav: (p: Page) => void }) {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<"none" | "new" | "edit">("none");
  const [form, setForm] = useState<typeof BLANK_WORKER>(BLANK_WORKER);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (q?: string) => {
    setLoading(true);
    const data = await window.api.listWorkers(q);
    setWorkers(data as Worker[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  function openNew() { setForm(BLANK_WORKER); setEditId(null); setModal("new"); }
  function openEdit(w: Worker) {
    setForm({ id_number: w.id_number, id_type: w.id_type, first_name: w.first_name, middle_name: w.middle_name ?? "", last_name: w.last_name, date_of_birth: w.date_of_birth ?? "", gender: w.gender ?? "", occupation: w.occupation ?? "", department: w.department ?? "", division: w.division ?? "", noise_exposure: w.noise_exposure ?? 0 });
    setEditId(w.id);
    setModal("edit");
  }

  async function save() {
    setSaving(true);
    if (modal === "new") await window.api.createWorker(form);
    else if (editId) await window.api.updateWorker(editId, form);
    setSaving(false);
    setModal("none");
    load(search || undefined);
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    load(search || undefined);
  }

  const f = (key: keyof typeof form, label: string, placeholder?: string, type = "text") => (
    <div key={key}>
      <label className="block text-[11px] text-[#555] mb-1 uppercase tracking-wide">{label}</label>
      <input
        type={type}
        value={String(form[key])}
        onChange={e => setForm(f => ({ ...f, [key]: type === "number" ? Number(e.target.value) : e.target.value }))}
        placeholder={placeholder}
        className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white placeholder:text-[#444] focus:outline-none focus:border-[#333]"
      />
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[18px] font-semibold text-white">Worker Registry</h1>
          <p className="text-[13px] text-[#555] mt-0.5">{workers.length} workers</p>
        </div>
        <button onClick={openNew} className="flex items-center gap-2 px-3 py-1.5 text-[13px] bg-white text-black font-medium rounded-md hover:bg-[#e5e5e5] transition-colors">
          <Plus className="w-3.5 h-3.5" /> Add Worker
        </button>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or ID number…"
            className="w-full bg-[#111] border border-[#1f1f1f] rounded-md pl-9 pr-3 py-2 text-[13px] text-white placeholder:text-[#555] focus:outline-none focus:border-[#333]"
          />
        </div>
        <button type="submit" className="px-4 py-2 text-[13px] text-[#aaa] border border-[#1f1f1f] rounded-md hover:border-[#333] hover:text-white transition-colors">Search</button>
        {search && <button type="button" onClick={() => { setSearch(""); load(); }} className="px-3 py-2 text-[13px] text-[#666] hover:text-white transition-colors"><X className="w-4 h-4" /></button>}
      </form>

      <div className="bg-[#111] border border-[#1a1a1a] rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 text-[#555] animate-spin" /></div>
        ) : workers.length === 0 ? (
          <div className="flex flex-col items-center py-16"><Users className="w-8 h-8 text-[#333] mb-3" /><p className="text-[13px] text-[#666]">No workers found</p></div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#1a1a1a]">
                {["ID Number", "Name", "Age", "Gender", "Department", "Registered", ""].map(h => (
                  <th key={h} className="text-left text-[11px] text-[#555] font-medium px-4 py-2.5 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {workers.map(w => (
                <tr key={w.id} className="border-b border-[#161616] hover:bg-[#141414] transition-colors">
                  <td className="px-4 py-3">
                    <span className="font-mono text-[13px] text-[#aaa]">{w.id_number}</span>
                    <span className="ml-2 text-[11px] text-[#555] uppercase">{w.id_type === "passport" ? "PP" : "ID"}</span>
                  </td>
                  <td className="px-4 py-3 text-[13px] text-white font-medium">{w.first_name} {w.last_name}</td>
                  <td className="px-4 py-3 text-[13px] text-[#8c8c8c]">{age(w.date_of_birth)}</td>
                  <td className="px-4 py-3 text-[13px] text-[#8c8c8c] capitalize">{w.gender || "—"}</td>
                  <td className="px-4 py-3 text-[13px] text-[#8c8c8c]">{w.department || "—"}</td>
                  <td className="px-4 py-3 text-[13px] text-[#666]">{fmtDate(w.created_at)}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => openEdit(w)} className="text-[12px] text-[#555] hover:text-white transition-colors">Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {(modal === "new" || modal === "edit") && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-[#111] border border-[#1f1f1f] rounded-xl w-full max-w-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-white">{modal === "new" ? "Register Worker" : "Edit Worker"}</h2>
              <button onClick={() => setModal("none")}><X className="w-4 h-4 text-[#555] hover:text-white" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {f("id_number", "SA ID / Passport No. *", "8001015009087")}
              <div>
                <label className="block text-[11px] text-[#555] mb-1 uppercase tracking-wide">ID Type</label>
                <select value={form.id_type} onChange={e => setForm(f => ({ ...f, id_type: e.target.value }))} className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white focus:outline-none focus:border-[#333]">
                  <option value="sa_id">SA ID</option>
                  <option value="passport">Passport</option>
                </select>
              </div>
              {f("first_name", "First Name *", "Thabo")}
              {f("middle_name", "Middle Name", "Joseph")}
              <div className="col-span-2">{f("last_name", "Last Name *", "Molefe")}</div>
              {f("date_of_birth", "Date of Birth", "", "date")}
              <div>
                <label className="block text-[11px] text-[#555] mb-1 uppercase tracking-wide">Gender</label>
                <select value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value }))} className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white focus:outline-none focus:border-[#333]">
                  <option value="">— Select —</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              {f("occupation", "Occupation", "Machine Operator")}
              {f("department", "Department", "Production")}
              {f("division", "Division / Site", "Plant A")}
              <div className="col-span-2 flex items-center gap-3">
                <input type="checkbox" id="noise" checked={!!form.noise_exposure} onChange={e => setForm(f => ({ ...f, noise_exposure: e.target.checked ? 1 : 0 }))} className="w-4 h-4" />
                <label htmlFor="noise" className="text-[13px] text-[#aaa]">Noise exposure area (requires audiometry)</label>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={save} disabled={!form.id_number || !form.first_name || !form.last_name || saving} className="flex items-center gap-2 px-4 py-2 bg-white text-black text-[13px] font-medium rounded-md hover:bg-[#e5e5e5] disabled:opacity-40 transition-colors">
                <Save className="w-3.5 h-3.5" />{saving ? "Saving…" : "Save"}
              </button>
              <button onClick={() => setModal("none")} className="px-4 py-2 text-[13px] text-[#666] hover:text-white transition-colors">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
