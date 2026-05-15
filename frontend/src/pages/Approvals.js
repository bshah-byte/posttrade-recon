import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { RecommendationCard } from "../components/RecommendationCard";
export default function Approvals() {
    const [items, setItems] = useState([]);
    const [busy, setBusy] = useState(null);
    async function refresh() {
        const res = await api.listProposals();
        setItems(res.items.sort((a, b) => b.created_at.localeCompare(a.created_at)));
    }
    useEffect(() => {
        refresh();
    }, []);
    async function decide(p, decision) {
        setBusy(p.proposal_id);
        try {
            await api.decide(p.proposal_id, decision, "demo.analyst@verition.com", decision === "APPROVE" ? "Reviewed in approvals queue." : "Rejected in approvals queue.");
            await refresh();
        }
        finally {
            setBusy(null);
        }
    }
    return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { children: [_jsx("div", { className: "text-xs uppercase tracking-wider text-accent-400 font-semibold", children: "Human-in-the-loop" }), _jsx("h1", { className: "text-2xl font-semibold text-white mt-1", children: "Approvals queue" }), _jsx("p", { className: "text-sm text-slate-400 mt-1 max-w-3xl", children: "All agent recommendations require analyst sign-off before any update is written back to the IVP Security Master. Decisions are captured in the audit log." })] }), items.length === 0 ? (_jsxs("div", { className: "card p-8 text-center text-slate-400", children: ["No proposals yet. Run the orchestrator from a", " ", _jsx(Link, { to: "/", className: "text-accent-400 hover:text-accent-300", children: "break detail page" }), " ", "to see them flow in."] })) : (_jsx("div", { className: "grid grid-cols-1 lg:grid-cols-2 gap-4", children: items.map((p) => (_jsxs("div", { className: "space-y-2", children: [_jsxs(Link, { to: `/breaks/${p.break_id}`, className: "text-xs text-slate-400 hover:text-white font-mono", children: [p.break_id, " \u2192"] }), _jsx(RecommendationCard, { proposal: p, onApprove: () => decide(p, "APPROVE"), onReject: () => decide(p, "REJECT"), busy: busy === p.proposal_id })] }, p.proposal_id))) }))] }));
}
