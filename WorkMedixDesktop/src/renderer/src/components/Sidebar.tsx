import type { Page } from "../App";
import {
  LayoutDashboard, Building2, Users, Stethoscope,
  Award, Settings, Shield,
} from "lucide-react";

const NAV = [
  { name: "dashboard",    label: "Dashboard",     icon: LayoutDashboard },
  { name: "sessions",     label: "Sessions",      icon: Stethoscope },
  { name: "workers",      label: "Workers",       icon: Users },
  { name: "companies",    label: "Companies",     icon: Building2 },
  { name: "certificates", label: "Certificates",  icon: Award },
] as const;

interface Props {
  current: string;
  nav: (p: Page) => void;
}

export default function Sidebar({ current, nav }: Props) {
  return (
    <aside className="flex flex-col w-[220px] bg-[#0a0a0a] border-r border-[#1a1a1a] flex-shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-14 border-b border-[#1a1a1a] drag-region">
        <div className="w-7 h-7 bg-white rounded-lg flex items-center justify-center flex-shrink-0 no-drag">
          <Shield className="w-4 h-4 text-black" />
        </div>
        <div className="no-drag">
          <p className="text-[14px] font-semibold text-white tracking-tight leading-none">WorkMedix</p>
          <p className="text-[10px] text-[#555] mt-0.5">OHS Desktop</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        {NAV.map(({ name, label, icon: Icon }) => {
          const active = current === name;
          return (
            <button
              key={name}
              onClick={() => nav({ name } as Page)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-[13px] font-medium transition-colors text-left ${
                active ? "bg-white text-black" : "text-[#777] hover:bg-[#161616] hover:text-white"
              }`}
            >
              <Icon className={`w-[15px] h-[15px] flex-shrink-0 ${active ? "text-black" : "text-[#555]"}`} />
              {label}
            </button>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="px-2 py-3 border-t border-[#1a1a1a]">
        <button
          onClick={() => nav({ name: "settings" })}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-[13px] font-medium transition-colors text-left ${
            current === "settings" ? "bg-white text-black" : "text-[#777] hover:bg-[#161616] hover:text-white"
          }`}
        >
          <Settings className={`w-[15px] h-[15px] flex-shrink-0 ${current === "settings" ? "text-black" : "text-[#555]"}`} />
          Settings
        </button>
      </div>
    </aside>
  );
}
