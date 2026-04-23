import { useEffect, useState } from "react";
import { Building2, Plus, ChevronRight, Loader2, X, Save } from "lucide-react";
import type { Page } from "../App";

interface Company {
  id: string; name: string; registration_number: string; industry: string;
  address: string; city: string; contact_name: string;
  contact_email: string; contact_phone: string; session_count: number;
}

const BLANK: Omit<Company, "id" | "session_count"> = {
  name: "", registration_number: "", industry: "",
  address: "", city: "", contact_name: "", contact_email: "", contact_phone: "",
};

export default function Companies({ nav: _nav }: { nav: (p: Page) => void }) {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<"none" | "new" | "edit">("none");
  const [form, setForm] = useState<Omit<Company, "id" | "session_count">>(BLANK);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const data = await window.api.listCompanies();
    setCompanies(data as Company[]);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  function openNew() { setForm(BLANK); setEditId(null); setModal("new"); }
  function openEdit(c: Company) {
    setForm({ name: c.name, registration_number: c.registration_number ?? "", industry: c.industry ?? "", address: c.address ?? "", city: c.city ?? "", contact_name: c.contact_name ?? "", contact_email: c.contact_email ?? "", contact_phone: c.contact_phone ?? "" });
    setEditId(c.id);
    setModal("edit");
  }

  async function save() {
    setSaving(true);
    if (modal === "new") await window.api.createCompany(form);
    else if (editId) await window.api.updateCompany(editId, form);
    setSaving(false);
    setModal("none");
    load();
  }

  async function del(id: string) {
    if (!confirm("Delete this company? This cannot be undone.")) return;
    await window.api.deleteCompany(id);
    load();
  }

  const field = (key: keyof typeof form, label: string, placeholder?: string) => (
    <div key={key}>
      <label className="block text-[11px] text-[#555] mb-1 uppercase tracking-wide">{label}</label>
      <input
        value={form[key]}
        onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
        placeholder={placeholder}
        className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white placeholder:text-[#444] focus:outline-none focus:border-[#333]"
      />
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[18px] font-semibold text-white">Companies</h1>
          <p className="text-[13px] text-[#555] mt-0.5">{companies.length} client companies</p>
        </div>
        <button onClick={openNew} className="flex items-center gap-2 px-3 py-1.5 text-[13px] bg-white text-black font-medium rounded-md hover:bg-[#e5e5e5] transition-colors">
          <Plus className="w-3.5 h-3.5" /> Add Company
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 text-[#555] animate-spin" /></div>
      ) : companies.length === 0 ? (
        <div className="bg-[#111] border border-[#1a1a1a] rounded-xl p-12 text-center">
          <Building2 className="w-8 h-8 text-[#333] mx-auto mb-3" />
          <p className="text-[13px] text-[#666]">No companies yet</p>
        </div>
      ) : (
        <div className="bg-[#111] border border-[#1a1a1a] rounded-xl overflow-hidden">
          {companies.map((c, i) => (
            <div key={c.id} className={`flex items-center px-5 py-4 hover:bg-[#161616] transition-colors ${i > 0 ? "border-t border-[#1a1a1a]" : ""}`}>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium text-white truncate">{c.name}</p>
                <p className="text-[12px] text-[#555] mt-0.5">
                  {[c.industry, c.city].filter(Boolean).join(" · ")}
                  {c.session_count > 0 && ` · ${c.session_count} session${c.session_count !== 1 ? "s" : ""}`}
                </p>
              </div>
              <div className="flex items-center gap-2 ml-4">
                <button onClick={() => openEdit(c)} className="text-[12px] text-[#555] hover:text-white transition-colors px-2 py-1">Edit</button>
                <button onClick={() => del(c.id)} className="text-[12px] text-[#555] hover:text-red-400 transition-colors px-2 py-1">Delete</button>
                <ChevronRight className="w-4 h-4 text-[#333]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {(modal === "new" || modal === "edit") && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-[#111] border border-[#1f1f1f] rounded-xl w-full max-w-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-white">{modal === "new" ? "Add Company" : "Edit Company"}</h2>
              <button onClick={() => setModal("none")}><X className="w-4 h-4 text-[#555] hover:text-white" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">{field("name", "Company Name *", "Acme Mining Ltd")}</div>
              {field("registration_number", "Registration No.", "2020/123456/07")}
              {field("industry", "Industry", "Mining")}
              {field("address", "Address", "123 Main St")}
              {field("city", "City", "Johannesburg")}
              {field("contact_name", "Contact Person", "John Smith")}
              {field("contact_email", "Contact Email", "john@acme.co.za")}
              {field("contact_phone", "Contact Phone", "+27 11 123 4567")}
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={save} disabled={!form.name || saving} className="flex items-center gap-2 px-4 py-2 bg-white text-black text-[13px] font-medium rounded-md hover:bg-[#e5e5e5] disabled:opacity-40 transition-colors">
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
