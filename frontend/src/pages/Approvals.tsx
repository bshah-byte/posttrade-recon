import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { RecommendationCard } from "../components/RecommendationCard";
import type { Proposal } from "../types";

export default function Approvals() {
  const [items, setItems] = useState<Proposal[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  async function refresh() {
    const res = await api.listProposals();
    setItems(res.items.sort((a, b) => b.created_at.localeCompare(a.created_at)));
  }

  useEffect(() => {
    refresh();
  }, []);

  async function decide(p: Proposal, decision: "APPROVE" | "REJECT") {
    setBusy(p.proposal_id);
    try {
      await api.decide(
        p.proposal_id,
        decision,
        "demo.analyst@verition.com",
        decision === "APPROVE" ? "Reviewed in approvals queue." : "Rejected in approvals queue.",
      );
      await refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-wider text-accent-400 font-semibold">
          Human-in-the-loop
        </div>
        <h1 className="text-2xl font-semibold text-white mt-1">Approvals queue</h1>
        <p className="text-sm text-slate-400 mt-1 max-w-3xl">
          All agent recommendations require analyst sign-off before any update is written back to
          the IVP Security Master. Decisions are captured in the audit log.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="card p-8 text-center text-slate-400">
          No proposals yet. Run the orchestrator from a{" "}
          <Link to="/" className="text-accent-400 hover:text-accent-300">
            break detail page
          </Link>{" "}
          to see them flow in.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {items.map((p) => (
            <div key={p.proposal_id} className="space-y-2">
              <Link
                to={`/breaks/${p.break_id}`}
                className="text-xs text-slate-400 hover:text-white font-mono"
              >
                {p.break_id} →
              </Link>
              <RecommendationCard
                proposal={p}
                onApprove={() => decide(p, "APPROVE")}
                onReject={() => decide(p, "REJECT")}
                busy={busy === p.proposal_id}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
