import { useEffect, useState } from "react";
import { Award, Loader2, Download } from "lucide-react";
import type { Page } from "../App";
import { fmtDate } from "../lib/utils";

interface Cert {
  id: string; certificate_number: string; fitness_status: string;
  issued_at: string; valid_until: string;
  first_name: string; last_name: string; id_number: string;
  company_name: string; session_date: string;
  restrictions: string; nurse_name: string;
}

const FITNESS_COLOR: Record<string, string> = {
  fit:                "text-green-400 bg-green-400/10 border-green-400/20",
  fit_with_condition: "text-amber-400 bg-amber-400/10 border-amber-400/20",
  temporarily_unfit:  "text-orange-400 bg-orange-400/10 border-orange-400/20",
  unfit:              "text-red-400 bg-red-400/10 border-red-400/20",
};

export default function Certificates({ nav: _nav }: { nav: (p: Page) => void }) {
  const [certs, setCerts] = useState<Cert[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<string | null>(null);

  useEffect(() => {
    window.api.listCerts().then(d => { setCerts(d as Cert[]); setLoading(false); });
  }, []);

  async function exportPdf(certId: string) {
    setExporting(certId);
    await window.api.exportCertPdf(certId);
    setExporting(null);
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      <div>
        <h1 className="text-[18px] font-semibold text-white">Certificates of Fitness</h1>
        <p className="text-[13px] text-[#555] mt-0.5">{certs.length} certificates issued</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 text-[#555] animate-spin" /></div>
      ) : certs.length === 0 ? (
        <div className="bg-[#111] border border-[#1a1a1a] rounded-xl p-12 text-center">
          <Award className="w-8 h-8 text-[#333] mx-auto mb-3" />
          <p className="text-[13px] text-[#666]">No certificates yet</p>
        </div>
      ) : (
        <div className="bg-[#111] border border-[#1a1a1a] rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#1a1a1a]">
                {["Certificate No.", "Worker", "Company", "Issued", "Valid Until", "Status", ""].map(h => (
                  <th key={h} className="text-left text-[11px] text-[#555] font-medium px-4 py-2.5 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {certs.map(c => (
                <tr key={c.id} className="border-b border-[#161616] hover:bg-[#141414] transition-colors">
                  <td className="px-4 py-3 font-mono text-[13px] text-[#aaa]">{c.certificate_number}</td>
                  <td className="px-4 py-3">
                    <p className="text-[13px] text-white font-medium">{c.first_name} {c.last_name}</p>
                    <p className="text-[11px] text-[#555]">{c.id_number}</p>
                  </td>
                  <td className="px-4 py-3 text-[13px] text-[#8c8c8c]">{c.company_name}</td>
                  <td className="px-4 py-3 text-[13px] text-[#666]">{fmtDate(c.issued_at)}</td>
                  <td className="px-4 py-3 text-[13px] text-[#666]">{c.valid_until ? fmtDate(c.valid_until) : "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border capitalize ${FITNESS_COLOR[c.fitness_status] ?? "text-[#777] bg-[#1a1a1a] border-[#2a2a2a]"}`}>
                      {c.fitness_status?.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => exportPdf(c.id)}
                      disabled={exporting === c.id}
                      className="flex items-center gap-1.5 text-[12px] text-[#555] hover:text-white transition-colors disabled:opacity-40 ml-auto"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {exporting === c.id ? "…" : "PDF"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
