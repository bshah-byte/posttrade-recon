import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { SourcePill } from "../components/SourcePill";
import { StatusPill } from "../components/StatusPill";
export default function Dashboard() {
    const [items, setItems] = useState([]);
    const [filter, setFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        api
            .listBreaks()
            .then((res) => setItems(res.items))
            .finally(() => setLoading(false));
    }, []);
    const filtered = useMemo(() => (filter === "ALL" ? items : items.filter((b) => b.status === filter)), [items, filter]);
    const stats = useMemo(() => {
        const open = items.filter((b) => b.status === "OPEN").length;
        const resolved = items.filter((b) => b.status === "RESOLVED").length;
        const sources = new Set(items.map((b) => b.source_system));
        return { total: items.length, open, resolved, sources: sources.size };
    }, [items]);
    return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { children: [_jsx("div", { className: "text-xs uppercase tracking-wider text-accent-400 font-semibold", children: "Pilot \u00B7 Security Not Found" }), _jsx("h1", { className: "text-2xl font-semibold text-white mt-1", children: "Trade break dashboard" }), _jsx("p", { className: "text-sm text-slate-400 mt-1 max-w-3xl", children: "Reconciliation breaks from Calypso, Geneva, and Aladdin land here. The agentic AI orchestrator triages each break end to end against the IVP Security Master and Bloomberg, then stages a proposal for analyst approval." })] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-4 gap-4", children: [_jsx(Stat, { label: "Total breaks today", value: stats.total }), _jsx(Stat, { label: "Open", value: stats.open, tone: "amber" }), _jsx(Stat, { label: "Resolved (HITL)", value: stats.resolved, tone: "emerald" }), _jsx(Stat, { label: "Source systems", value: stats.sources })] }), _jsxs("div", { className: "card overflow-hidden", children: [_jsxs("div", { className: "flex items-center justify-between px-5 py-3 border-b border-white/5", children: [_jsx("div", { className: "text-sm font-semibold text-white", children: "Today's breaks" }), _jsx("div", { className: "flex items-center gap-1 text-xs", children: ["ALL", "OPEN", "RESOLVED"].map((f) => (_jsx("button", { onClick: () => setFilter(f), className: `px-3 py-1 rounded-md transition-colors ${filter === f
                                        ? "bg-white/10 text-white"
                                        : "text-slate-400 hover:text-white hover:bg-white/5"}`, children: f }, f))) })] }), _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { className: "text-left text-xs uppercase tracking-wide text-slate-400 bg-white/[0.03]", children: _jsxs("tr", { children: [_jsx("th", { className: "px-5 py-3", children: "Break" }), _jsx("th", { className: "px-5 py-3", children: "Source" }), _jsx("th", { className: "px-5 py-3", children: "Instrument" }), _jsx("th", { className: "px-5 py-3", children: "Trade" }), _jsx("th", { className: "px-5 py-3 text-right", children: "Notional" }), _jsx("th", { className: "px-5 py-3", children: "Captured" }), _jsx("th", { className: "px-5 py-3", children: "Status" }), _jsx("th", { className: "px-5 py-3" })] }) }), _jsxs("tbody", { children: [loading && (_jsx("tr", { children: _jsx("td", { className: "px-5 py-6 text-slate-400", colSpan: 8, children: "Loading\u2026" }) })), !loading &&
                                            filtered.map((b) => {
                                                const notional = b.trade.quantity * b.trade.price;
                                                return (_jsxs("tr", { className: "border-t border-white/5 hover:bg-white/[0.03] transition-colors", children: [_jsx("td", { className: "px-5 py-3 font-mono text-xs text-white", children: b.break_id }), _jsx("td", { className: "px-5 py-3", children: _jsx(SourcePill, { source: b.source_system }) }), _jsxs("td", { className: "px-5 py-3", children: [_jsx("div", { className: "text-white", children: b.trade.instrument_hint }), _jsx("div", { className: "text-xs text-slate-400 font-mono", children: b.trade.isin_supplied })] }), _jsxs("td", { className: "px-5 py-3", children: [_jsx("div", { className: "text-slate-200", children: b.trade.trade_id }), _jsxs("div", { className: "text-xs text-slate-400", children: [b.trade.side, " \u00B7 ", b.trade.portfolio] })] }), _jsxs("td", { className: "px-5 py-3 text-right font-mono text-slate-200", children: [notional.toLocaleString(undefined, {
                                                                    maximumFractionDigits: 0,
                                                                }), " ", _jsx("span", { className: "text-slate-500", children: b.trade.currency })] }), _jsx("td", { className: "px-5 py-3 text-slate-300 text-xs", children: new Date(b.captured_at).toLocaleString() }), _jsx("td", { className: "px-5 py-3", children: _jsx(StatusPill, { status: b.status }) }), _jsx("td", { className: "px-5 py-3 text-right", children: _jsx(Link, { to: `/breaks/${b.break_id}`, className: "btn-ghost py-1 px-3", children: "Open \u2192" }) })] }, b.break_id));
                                            }), !loading && filtered.length === 0 && (_jsx("tr", { children: _jsx("td", { className: "px-5 py-8 text-slate-400 text-center", colSpan: 8, children: "No breaks match the current filter." }) }))] })] }) })] })] }));
}
function Stat({ label, value, tone = "slate", }) {
    const tones = {
        slate: "text-white",
        amber: "text-amber-300",
        emerald: "text-emerald-300",
    };
    return (_jsxs("div", { className: "card p-5", children: [_jsx("div", { className: "text-xs uppercase tracking-wide text-slate-400", children: label }), _jsx("div", { className: `text-3xl font-semibold mt-1 ${tones[tone]}`, children: value })] }));
}
