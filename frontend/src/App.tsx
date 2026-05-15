import { Link, Route, Routes, useLocation } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import BreakDetail from "./pages/BreakDetail";
import Approvals from "./pages/Approvals";
import Architecture from "./pages/Architecture";

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-[1400px] px-6 py-8">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/breaks/:id" element={<BreakDetail />} />
          <Route path="/approvals" element={<Approvals />} />
          <Route path="/architecture" element={<Architecture />} />
        </Routes>
      </main>
      <footer className="border-t border-white/5 px-6 py-4 text-xs text-slate-500">
        Verition Post-Trade Reconciliation · Agentic AI demo · AWS Bedrock + Bedrock AgentCore
      </footer>
    </div>
  );
}

function Header() {
  const loc = useLocation();
  const navItem = (to: string, label: string) => (
    <Link
      to={to}
      className={`px-3 py-1.5 rounded-md text-sm transition-colors ${
        loc.pathname === to || (to !== "/" && loc.pathname.startsWith(to))
          ? "bg-white/10 text-white"
          : "text-slate-300 hover:text-white hover:bg-white/5"
      }`}
    >
      {label}
    </Link>
  );
  return (
    <header className="border-b border-white/5 bg-ink-900/80 backdrop-blur sticky top-0 z-20">
      <div className="mx-auto max-w-[1400px] px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-accent-400 to-accent-600 grid place-items-center font-bold text-ink-900">
            V
          </div>
          <div>
            <div className="text-sm font-semibold text-white leading-tight">Verition</div>
            <div className="text-xs text-slate-400 leading-tight">
              Post-Trade Reconciliation · Agentic AI
            </div>
          </div>
        </div>
        <nav className="flex items-center gap-1">
          {navItem("/", "Breaks")}
          {navItem("/approvals", "Approvals")}
          {navItem("/architecture", "Architecture")}
        </nav>
        <div className="flex items-center gap-2">
          <span className="pill bg-emerald-500/10 text-emerald-300 border border-emerald-400/20">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Bedrock AgentCore · sandbox
          </span>
        </div>
      </div>
    </header>
  );
}
