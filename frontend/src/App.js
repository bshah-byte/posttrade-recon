import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import BreakDetail from "./pages/BreakDetail";
import Approvals from "./pages/Approvals";
import Architecture from "./pages/Architecture";
export default function App() {
    return (_jsxs("div", { className: "min-h-screen flex flex-col", children: [_jsx(Header, {}), _jsx("main", { className: "flex-1 mx-auto w-full max-w-[1400px] px-6 py-8", children: _jsxs(Routes, { children: [_jsx(Route, { path: "/", element: _jsx(Dashboard, {}) }), _jsx(Route, { path: "/breaks/:id", element: _jsx(BreakDetail, {}) }), _jsx(Route, { path: "/approvals", element: _jsx(Approvals, {}) }), _jsx(Route, { path: "/architecture", element: _jsx(Architecture, {}) })] }) }), _jsx("footer", { className: "border-t border-white/5 px-6 py-4 text-xs text-slate-500", children: "Verition Post-Trade Reconciliation \u00B7 Agentic AI demo \u00B7 AWS Bedrock + Bedrock AgentCore" })] }));
}
function Header() {
    const loc = useLocation();
    const navItem = (to, label) => (_jsx(Link, { to: to, className: `px-3 py-1.5 rounded-md text-sm transition-colors ${loc.pathname === to || (to !== "/" && loc.pathname.startsWith(to))
            ? "bg-white/10 text-white"
            : "text-slate-300 hover:text-white hover:bg-white/5"}`, children: label }));
    return (_jsx("header", { className: "border-b border-white/5 bg-ink-900/80 backdrop-blur sticky top-0 z-20", children: _jsxs("div", { className: "mx-auto max-w-[1400px] px-6 h-16 flex items-center justify-between", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "h-9 w-9 rounded-lg bg-gradient-to-br from-accent-400 to-accent-600 grid place-items-center font-bold text-ink-900", children: "V" }), _jsxs("div", { children: [_jsx("div", { className: "text-sm font-semibold text-white leading-tight", children: "Verition" }), _jsx("div", { className: "text-xs text-slate-400 leading-tight", children: "Post-Trade Reconciliation \u00B7 Agentic AI" })] })] }), _jsxs("nav", { className: "flex items-center gap-1", children: [navItem("/", "Breaks"), navItem("/approvals", "Approvals"), navItem("/architecture", "Architecture")] }), _jsx("div", { className: "flex items-center gap-2", children: _jsxs("span", { className: "pill bg-emerald-500/10 text-emerald-300 border border-emerald-400/20", children: [_jsx("span", { className: "h-1.5 w-1.5 rounded-full bg-emerald-400" }), " Bedrock AgentCore \u00B7 sandbox"] }) })] }) }));
}
