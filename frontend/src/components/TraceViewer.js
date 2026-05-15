import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef } from "react";
export function TraceViewer({ events, running }) {
    const endRef = useRef(null);
    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }, [events.length]);
    return (_jsxs("div", { className: "card overflow-hidden", children: [_jsxs("div", { className: "flex items-center justify-between border-b border-white/5 px-5 py-3", children: [_jsxs("div", { children: [_jsx("div", { className: "text-sm font-semibold text-white", children: "Agent trace" }), _jsx("div", { className: "text-xs text-slate-400", children: "Streamed from Bedrock AgentCore Runtime over WebSocket" })] }), _jsx("div", { className: "flex items-center gap-2", children: running ? (_jsxs("span", { className: "pill bg-accent-500/10 text-accent-400 border border-accent-400/20", children: [_jsx("span", { className: "h-1.5 w-1.5 rounded-full bg-accent-400 animate-pulse" }), " Running"] })) : events.length > 0 ? (_jsx("span", { className: "pill bg-emerald-500/10 text-emerald-300 border border-emerald-400/20", children: "Complete" })) : (_jsx("span", { className: "pill bg-white/10 text-slate-300", children: "Idle" })) })] }), _jsxs("div", { className: "max-h-[640px] overflow-y-auto px-5 py-4 space-y-3", children: [events.length === 0 && (_jsxs("div", { className: "text-sm text-slate-400 italic", children: ["Click ", _jsx("span", { className: "text-white font-medium", children: "Triage with AI" }), " to start the orchestrator. Events will stream here."] })), events.map((ev) => (_jsx(TraceRow, { ev: ev }, ev.id))), _jsx("div", { ref: endRef })] })] }));
}
function TraceRow({ ev }) {
    const time = new Date(ev.ts).toLocaleTimeString();
    switch (ev.kind) {
        case "agent_start":
            return (_jsx(Row, { time: time, icon: "\uD83E\uDD16", tone: "accent", title: ev.agent, subtitle: ev.message }));
        case "thought":
            return (_jsx(Row, { time: time, icon: "\uD83D\uDCAD", tone: "slate", title: `${ev.agent} reasoning`, subtitle: ev.text }));
        case "tool_call":
            return (_jsx(Row, { time: time, icon: "\u2192", tone: "violet", title: `MCP call · ${ev.server}.${ev.tool}`, json: ev.args }));
        case "tool_result":
            return (_jsx(Row, { time: time, icon: "\u2190", tone: "emerald", title: `MCP result · ${ev.server}.${ev.tool}`, json: ev.result }));
        case "classification":
            return (_jsx(Row, { time: time, icon: "\uD83C\uDFF7", tone: "amber", title: `Classified as ${ev.cause}`, subtitle: ev.rationale }));
        case "handoff":
            return (_jsx(Row, { time: time, icon: "\u21AA", tone: "cyan", title: `Handoff → ${ev.to}`, subtitle: ev.break_id }));
        case "specialist_proposal":
            return (_jsx(Row, { time: time, icon: "\uD83D\uDCDD", tone: "cyan", title: `Specialist proposal · confidence ${(ev.proposal.confidence * 100).toFixed(0)}%`, subtitle: ev.proposal.rationale }));
        case "final":
            return (_jsx(Row, { time: time, icon: "\u2705", tone: "emerald", title: "Recommendation staged for analyst approval", subtitle: `${ev.proposal.proposal_id} · confidence ${(ev.proposal.confidence * 100).toFixed(0)}%` }));
        case "error":
            return _jsx(Row, { time: time, icon: "\u26A0", tone: "rose", title: "Error", subtitle: ev.message });
    }
}
const tones = {
    accent: "border-accent-400/30 bg-accent-500/5",
    slate: "border-white/10 bg-white/5",
    violet: "border-violet-400/30 bg-violet-500/5",
    emerald: "border-emerald-400/30 bg-emerald-500/5",
    amber: "border-amber-400/30 bg-amber-500/5",
    cyan: "border-cyan-400/30 bg-cyan-500/5",
    rose: "border-rose-400/30 bg-rose-500/5",
};
function Row({ time, icon, tone, title, subtitle, json }) {
    return (_jsx("div", { className: `rounded-xl border ${tones[tone]} px-4 py-3`, children: _jsxs("div", { className: "flex items-start gap-3", children: [_jsx("div", { className: "text-base leading-none mt-0.5", children: icon }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsxs("div", { className: "flex items-center justify-between gap-2", children: [_jsx("div", { className: "text-sm font-medium text-white truncate", children: title }), _jsx("div", { className: "text-[11px] text-slate-400 font-mono", children: time })] }), subtitle && (_jsx("div", { className: "text-xs text-slate-300 mt-1 leading-relaxed", children: subtitle })), json !== undefined && (_jsx("pre", { className: "mt-2 text-[11px] font-mono text-slate-300 bg-black/30 rounded-md p-2 overflow-x-auto whitespace-pre-wrap break-all", children: JSON.stringify(json, null, 2) }))] })] }) }));
}
