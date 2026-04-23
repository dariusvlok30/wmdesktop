import { useState } from "react";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Companies from "./pages/Companies";
import Workers from "./pages/Workers";
import Sessions from "./pages/Sessions";
import SessionDetail from "./pages/SessionDetail";
import ClinicPage from "./pages/Clinic";
import Certificates from "./pages/Certificates";
import Settings from "./pages/Settings";

export type Page =
  | { name: "dashboard" }
  | { name: "companies" }
  | { name: "workers" }
  | { name: "sessions" }
  | { name: "session"; id: string }
  | { name: "clinic"; sessionId: string; appointmentId: string }
  | { name: "certificates" }
  | { name: "settings" };

export default function App() {
  const [page, setPage] = useState<Page>({ name: "dashboard" });

  // Catch missing preload (window.api not injected)
  if (!window.api) {
    return (
      <div style={{ padding: 40, color: "#fff", fontFamily: "monospace" }}>
        <p style={{ color: "#f87171", fontSize: 16, marginBottom: 8 }}>Error: window.api is undefined</p>
        <p style={{ color: "#aaa", fontSize: 13 }}>The preload script did not load. Check DevTools console (Ctrl+Shift+I).</p>
      </div>
    );
  }

  function nav(p: Page) { setPage(p); }

  function renderPage() {
    switch (page.name) {
      case "dashboard":    return <Dashboard nav={nav} />;
      case "companies":    return <Companies nav={nav} />;
      case "workers":      return <Workers nav={nav} />;
      case "sessions":     return <Sessions nav={nav} />;
      case "session":      return <SessionDetail id={page.id} nav={nav} />;
      case "clinic":       return <ClinicPage sessionId={page.sessionId} appointmentId={page.appointmentId} nav={nav} />;
      case "certificates": return <Certificates nav={nav} />;
      case "settings":     return <Settings nav={nav} />;
    }
  }

  return (
    <div className="flex h-screen bg-[#0a0a0a] overflow-hidden">
      <Sidebar current={page.name} nav={nav} />
      <main className="flex-1 overflow-y-auto bg-[#0a0a0a]">
        {renderPage()}
      </main>
    </div>
  );
}
