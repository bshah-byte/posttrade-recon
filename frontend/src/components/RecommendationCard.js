import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { StatusPill } from "./StatusPill";
export function RecommendationCard({ proposal, onApprove, onReject, busy }) {
    const recKind = proposal.recommendation.kind ?? "PROPOSAL";
    return (_jsxs("div", { className: "card p-5", children: [_jsxs("div", { className: "flex items-center justify-between mb-4", children: [_jsxs("div", { children: [_jsxs("div", { className: "text-xs text-slate-400", children: ["Proposal ", proposal.proposal_id] }), _jsx("div", { className: "text-sm font-semibold text-white", children: recKind.replaceAll("_", " ") })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(ConfidenceBadge, { value: proposal.confidence }), _jsx(StatusPill, { status: proposal.status })] })] }), _jsx("div", { className: "text-sm text-slate-200 leading-relaxed mb-4", children: proposal.rationale }), _jsxs("div", { className: "rounded-lg bg-black/30 border border-white/5 p-3 mb-4", children: [_jsx("div", { className: "text-[11px] uppercase tracking-wide text-slate-400 mb-2", children: "Proposed action" }), _jsx("pre", { className: "text-xs font-mono text-slate-200 whitespace-pre-wrap break-all", children: JSON.stringify(proposal.recommendation, null, 2) })] }), proposal.status === "PENDING_APPROVAL" && (onApprove || onReject) && (_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("button", { className: "btn-primary", onClick: onApprove, disabled: busy, children: "\u2713 Approve & write to IVP" }), _jsx("button", { className: "btn-ghost", onClick: onReject, disabled: busy, children: "Reject" }), _jsx("div", { className: "ml-auto text-xs text-slate-400", children: "Requires analyst sign-off \u00B7 audit trail captured" })] })), proposal.status !== "PENDING_APPROVAL" && (_jsxs("div", { className: "text-xs text-slate-400", children: ["Decided by ", _jsx("span", { className: "text-slate-200", children: proposal.analyst ?? "—" }), proposal.decided_at && (_jsxs(_Fragment, { children: [" at ", new Date(proposal.decided_at).toLocaleString()] })), proposal.analyst_comment && (_jsxs("div", { className: "mt-1 italic", children: ["\u201C", proposal.analyst_comment, "\u201D"] }))] }))] }));
}
function ConfidenceBadge({ value }) {
    const pct = Math.round(value * 100);
    const tone = pct >= 90
        ? "bg-emerald-500/10 text-emerald-300 border border-emerald-400/20"
        : pct >= 75
            ? "bg-sky-500/10 text-sky-300 border border-sky-400/20"
            : "bg-amber-500/10 text-amber-300 border border-amber-400/20";
    return _jsxs("span", { className: `pill ${tone}`, children: [pct, "% confidence"] });
}
