import { useEffect, useState } from "react";
import { Users, Building2, Stethoscope, Award, TrendingUp } from "lucide-react";
import type { Page } from "../App";
import { fmtDate } from "../lib/utils";

const STATUS_COLOR: Record<string, string> = {
  scheduled:   "text-blue-400 bg-blue-400/10 border-blue-400/20",
  in_progress: "text-amber-400 bg-amber-400/10 border-amber-400/20",
  completed:   "text-green-400 bg-green-400/10 border-green-400/20",
  cancelled:   "text-red-400 bg-red-400/10 border-red-400/20",
};

interface Stats {
  totalWorkers: number;
  totalCompanies: number;
  activeSessions: number;
  todayCerts: number;
  totalCerts: number;
  recentSessions: Array<{
    id: string; session_date: string; status: string;
    company_name: string; worker_count: number; cert_count: number;
  }>;
}

export default function Dashboard({ nav }: { nav: (p: Page) => void }) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    window.api.getDashboardStats()
      .then(setStats)
      .catch((err: unknown) => {
        console.error("Dashboard stats failed:", err);
        // Show empty stats rather than hang on loader
        setStats({ totalWorkers: 0, totalCompanies: 0, activeSessions: 0, todayCerts: 0, totalCerts: 0, recentSessions: [] });
      });
  }, []);

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-5 h-5 border-2 border-[#333] border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  const cards = [
    { label: "Total Workers",    value: stats.totalWorkers,    icon: Users,       page: "workers" as const },
    { label: "Companies",        value: stats.totalCompanies,  icon: Building2,   page: "companies" as const },
    { label: "Active Sessions",  value: stats.activeSessions,  icon: Stethoscope, page: "sessions" as const },
    { label: "Certs Issued",     value: stats.totalCerts,      icon: Award,       page: "certificates" as const },
  ];

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
      <div>
        <h1 className="text-[20px] font-semibold text-white">Dashboard</h1>
        <p className="text-[13px] text-[#555] mt-0.5">Occupational health overview</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {cards.map(({ label, value, icon: Icon, page }) => (
          <button
            key={label}
            onClick={() => nav({ name: page })}
            className="group bg-[#111] border border-[#1a1a1a] rounded-xl p-5 text-left hover:border-[#2a2a2a] transition-colors"
          >
            <div className="flex items-center justify-between mb-3">
              <Icon className="w-4 h-4 text-[#555]" />
              <TrendingUp className="w-3 h-3 text-[#333] group-hover:text-[#555] transition-colors" />
            </div>
            <p className="text-[32px] font-bold text-white leading-none">{value}</p>
            <p className="text-[12px] text-[#555] mt-1.5 group-hover:text-[#777] transition-colors">{label}</p>
          </button>
        ))}
      </div>

      {/* Certs today highlight */}
      {stats.todayCerts > 0 && (
        <div className="bg-green-400/5 border border-green-400/15 rounded-xl px-5 py-4 flex items-center gap-3">
          <Award className="w-4 h-4 text-green-400 flex-shrink-0" />
          <p className="text-[13px] text-green-300">
            <span className="font-semibold">{stats.todayCerts}</span> certificate{stats.todayCerts !== 1 ? "s" : ""} issued today
          </p>
        </div>
      )}

      {/* Recent sessions */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[14px] font-semibold text-white">Recent Sessions</h2>
          <button onClick={() => nav({ name: "sessions" })} className="text-[12px] text-[#555] hover:text-white transition-colors">
            View all →
          </button>
        </div>

        {stats.recentSessions.length === 0 ? (
          <div className="bg-[#111] border border-[#1a1a1a] rounded-xl p-10 text-center">
            <p className="text-[13px] text-[#555]">No sessions yet.</p>
            <button onClick={() => nav({ name: "sessions" })} className="mt-2 text-[13px] text-white underline underline-offset-2">
              Create first session →
            </button>
          </div>
        ) : (
          <div className="bg-[#111] border border-[#1a1a1a] rounded-xl overflow-hidden">
            {stats.recentSessions.map((s, i) => (
              <button
                key={s.id}
                onClick={() => nav({ name: "session", id: s.id })}
                className={`w-full flex items-center justify-between px-5 py-3.5 hover:bg-[#161616] transition-colors text-left ${i > 0 ? "border-t border-[#1a1a1a]" : ""}`}
              >
                <div>
                  <p className="text-[13px] font-medium text-white">{s.company_name ?? "—"}</p>
                  <p className="text-[12px] text-[#555] mt-0.5">{fmtDate(s.session_date)} · {s.worker_count} workers · {s.cert_count} certs</p>
                </div>
                <span className={`text-[11px] font-medium px-2.5 py-1 rounded-full border capitalize ${STATUS_COLOR[s.status] ?? "text-[#777] bg-[#1a1a1a] border-[#2a2a2a]"}`}>
                  {s.status.replace("_", " ")}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "New Session",   page: "sessions" as const,     desc: "Start a company screening" },
          { label: "Add Worker",    page: "workers" as const,      desc: "Register an employee" },
          { label: "Companies",     page: "companies" as const,    desc: "Manage client companies" },
        ].map(({ label, page, desc }) => (
          <button
            key={label}
            onClick={() => nav({ name: page })}
            className="bg-[#111] border border-[#1a1a1a] rounded-xl p-4 text-left hover:border-[#2a2a2a] transition-colors"
          >
            <p className="text-[13px] font-semibold text-white">{label}</p>
            <p className="text-[12px] text-[#555] mt-1">{desc}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
