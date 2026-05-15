import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, openTriageStream } from "../api";
import { TraceViewer } from "../components/TraceViewer";
import { RecommendationCard } from "../components/RecommendationCard";
import { SourcePill } from "../components/SourcePill";
import { StatusPill } from "../components/StatusPill";
export default function BreakDetail() {
    const { id } = useParams();
    const [trade, setTrade] = useState(null);
    const [events, setEvents] = useState([]);
    const [running, setRunning] = useState(false);
    const [proposal, setProposal] = useState(null);
    const [busy, setBusy] = useState(false);
    const wsRef = useRef(null);
    useEffect(() => {
        if (!id)
            return;
        api.getBreak(id).then(setTrade);
    }, [id]);
    function startTriage() {
        if (!id)
            return;
        setEvents([]);
        setProposal(null);
        setRunning(true);
        const ws = openTriageStream(id, (raw) => {
            const ev = raw;
            setEvents((prev) => [...prev, ev]);
            if (ev.kind === "final") {
                setProposal(ev.proposal);
            }
        }, () => setRunning(false));
        wsRef.current = ws;
    }
    useEffect(() => {
        return () => wsRef.current?.close();
    }, []);
    async function decide(decision) {
        if (!proposal)
            return;
        setBusy(true);
        try {
            const updated = await api.decide(proposal.proposal_id, decision, "demo.analyst@verition.com", decision === "APPROVE" ? "Looks correct, applying." : "Disagree with classification.");
            setProposal(updated);
            if (id) {
                const fresh = await api.getBreak(id);
                setTrade(fresh);
            }
        }
        finally {
            setBusy(false);
        }
    }
    if (!trade) {
        return _jsx("div", { className: "text-slate-400", children: "Loading break\u2026" });
    }
    const notional = trade.trade.quantity * trade.trade.price;
    return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex items-center gap-3 text-sm text-slate-400", children: [_jsx(Link, { to: "/", className: "hover:text-white", children: "\u2190 Breaks" }), _jsx("span", { children: "/" }), _jsx("span", { className: "text-slate-200 font-mono", children: trade.break_id })] }), _jsxs("div", { className: "card p-5", children: [_jsxs("div", { className: "flex items-start justify-between gap-6 flex-wrap", children: [_jsxs("div", { children: [_jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsx("h1", { className: "text-xl font-semibold text-white", children: trade.trade.instrument_hint }), _jsx(SourcePill, { source: trade.source_system }), _jsx(StatusPill, { status: trade.status }), _jsx("span", { className: "pill bg-white/10 text-slate-200", children: trade.break_type })] }), _jsx("div", { className: "text-sm text-slate-300 mt-2 max-w-3xl", children: trade.raw_error })] }), _jsx("div", { className: "flex items-center gap-2", children: _jsx("button", { className: "btn-primary", onClick: startTriage, disabled: running || trade.status === "RESOLVED", children: running ? "Triaging…" : "⚡ Triage with AI" }) })] }), _jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-4 mt-6", children: [_jsx(Field, { label: "Trade ID", value: trade.trade.trade_id, mono: true }), _jsx(Field, { label: "Side / Qty", value: `${trade.trade.side} ${trade.trade.quantity.toLocaleString()}` }), _jsx(Field, { label: "Price", value: `${trade.trade.price.toFixed(2)} ${trade.trade.currency}` }), _jsx(Field, { label: "Notional", value: `${notional.toLocaleString(undefined, { maximumFractionDigits: 0 })} ${trade.trade.currency}` }), _jsx(Field, { label: "Trade date", value: trade.trade.trade_date }), _jsx(Field, { label: "Settle date", value: trade.trade.settle_date }), _jsx(Field, { label: "Counterparty", value: trade.trade.counterparty }), _jsx(Field, { label: "Portfolio", value: trade.trade.portfolio }), _jsx(Field, { label: "ISIN supplied", value: trade.trade.isin_supplied ?? "—", mono: true }), trade.trade.cusip_supplied && (_jsx(Field, { label: "CUSIP supplied", value: trade.trade.cusip_supplied, mono: true })), _jsx(Field, { label: "Captured at", value: new Date(trade.captured_at).toLocaleString() })] })] }), _jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-5 gap-6", children: [_jsx("div", { className: "lg:col-span-3", children: _jsx(TraceViewer, { events: events, running: running }) }), _jsxs("div", { className: "lg:col-span-2 space-y-4", children: [proposal ? (_jsx(RecommendationCard, { proposal: proposal, onApprove: () => decide("APPROVE"), onReject: () => decide("REJECT"), busy: busy })) : (_jsxs("div", { className: "card p-5 text-sm text-slate-400", children: [_jsx("div", { className: "text-white font-semibold mb-2", children: "Recommendation" }), "The orchestrator and specialist agents will produce a concrete proposal here. The analyst approves before any write-back to the IVP Security Master."] })), _jsx(Pipeline, {})] })] })] }));
}
function Field({ label, value, mono, }) {
    return (_jsxs("div", { children: [_jsx("div", { className: "text-xs uppercase tracking-wide text-slate-400", children: label }), _jsx("div", { className: `text-sm text-slate-100 mt-0.5 ${mono ? "font-mono" : ""}`, children: value })] }));
}
function Pipeline() {
    const stages = [
        { name: "Orchestrator", desc: "Pulls context, sub-classifies cause" },
        { name: "Specialist", desc: "One of 6: missing record, timing race, split, spinoff, merger, ID mismatch" },
        { name: "Reference data", desc: "IVP Security Master + Bloomberg via MCP" },
        { name: "Approval", desc: "Human-in-the-loop with full audit" },
    ];
    return (_jsxs("div", { className: "card p-5", children: [_jsx("div", { className: "text-sm font-semibold text-white mb-3", children: "Pipeline" }), _jsx("ol", { className: "space-y-3", children: stages.map((s, i) => (_jsxs("li", { className: "flex items-start gap-3", children: [_jsx("div", { className: "h-6 w-6 rounded-full bg-accent-500/20 border border-accent-400/30 grid place-items-center text-[11px] font-semibold text-accent-300", children: i + 1 }), _jsxs("div", { className: "flex-1", children: [_jsx("div", { className: "text-sm text-white", children: s.name }), _jsx("div", { className: "text-xs text-slate-400", children: s.desc })] })] }, s.name))) })] }));
}
