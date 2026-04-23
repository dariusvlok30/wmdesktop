import { useEffect, useState } from "react";
import { Folder, Settings as SettingsIcon, Save } from "lucide-react";
import type { Page } from "../App";

export default function Settings({ nav: _nav }: { nav: (p: Page) => void }) {
  const [dbPath, setDbPath] = useState("");
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [version, setVersion] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    window.api.getDbPath().then(setDbPath);
    window.api.getAllSettings().then(setSettings);
    window.api.getAppVersion().then(setVersion);
  }, []);

  async function changeDbPath() {
    const result = await window.api.chooseDbPath() as { ok: boolean; path?: string };
    if (result.ok && result.path) setDbPath(result.path);
  }

  async function save() {
    for (const [k, v] of Object.entries(settings)) {
      await window.api.setSetting(k, v);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 space-y-8">
      <div>
        <h1 className="text-[18px] font-semibold text-white">Settings</h1>
        <p className="text-[13px] text-[#555] mt-0.5">WorkMedix Desktop v{version}</p>
      </div>

      {/* Database */}
      <section className="bg-[#111] border border-[#1a1a1a] rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <Folder className="w-4 h-4 text-[#555]" />
          <h2 className="text-[14px] font-semibold text-white">Database</h2>
        </div>
        <div>
          <p className="text-[11px] text-[#555] mb-2 uppercase tracking-wide">Database File Path</p>
          <div className="flex gap-2">
            <div className="flex-1 bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[12px] text-[#666] font-mono truncate">
              {dbPath}
            </div>
            <button onClick={changeDbPath} className="px-3 py-2 text-[13px] text-[#aaa] border border-[#2a2a2a] rounded-md hover:border-[#444] hover:text-white transition-colors whitespace-nowrap">
              Change…
            </button>
          </div>
          <p className="text-[11px] text-[#444] mt-1.5">Change to a network share to allow multiple clinic machines to use the same database.</p>
        </div>
      </section>

      {/* Clinic settings */}
      <section className="bg-[#111] border border-[#1a1a1a] rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <SettingsIcon className="w-4 h-4 text-[#555]" />
          <h2 className="text-[14px] font-semibold text-white">Clinic Defaults</h2>
        </div>
        <div className="space-y-3">
          {[
            { key: "default_nurse", label: "Default Nurse / Clinician Name", placeholder: "Sr. N. Dlamini" },
            { key: "practice_name", label: "Practice / Company Name", placeholder: "WorkMedix OHS" },
            { key: "practice_hpcsa", label: "HPCSA Number", placeholder: "MP 0012345" },
          ].map(({ key, label, placeholder }) => (
            <div key={key}>
              <label className="block text-[11px] text-[#555] mb-1 uppercase tracking-wide">{label}</label>
              <input
                value={settings[key] ?? ""}
                onChange={e => setSettings(s => ({ ...s, [key]: e.target.value }))}
                placeholder={placeholder}
                className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white placeholder:text-[#444] focus:outline-none focus:border-[#333]"
              />
            </div>
          ))}
        </div>
        <button onClick={save} className="flex items-center gap-2 px-4 py-2 bg-white text-black text-[13px] font-medium rounded-md hover:bg-[#e5e5e5] transition-colors">
          <Save className="w-3.5 h-3.5" />
          {saved ? "Saved!" : "Save Settings"}
        </button>
      </section>
    </div>
  );
}
