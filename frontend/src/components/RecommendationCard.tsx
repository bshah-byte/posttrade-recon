import type { Proposal } from "../types";
import { StatusPill } from "./StatusPill";

interface Props {
  proposal: Proposal;
  onApprove?: () => void;
  onReject?: () => void;
  busy?: boolean;
}

export function RecommendationCard({ proposal, onApprove, onReject, busy }: Props) {
  const recKind = (proposal.recommendation as { kind?: string }).kind ?? "PROPOSAL";
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-xs text-slate-400">Proposal {proposal.proposal_id}</div>
          <div className="text-sm font-semibold text-white">{recKind.replaceAll("_", " ")}</div>
        </div>
        <div className="flex items-center gap-2">
          <ConfidenceBadge value={proposal.confidence} />
          <StatusPill status={proposal.status} />
        </div>
      </div>

      <div className="text-sm text-slate-200 leading-relaxed mb-4">{proposal.rationale}</div>

      <div className="rounded-lg bg-black/30 border border-white/5 p-3 mb-4">
        <div className="text-[11px] uppercase tracking-wide text-slate-400 mb-2">
          Proposed action
        </div>
        <pre className="text-xs font-mono text-slate-200 whitespace-pre-wrap break-all">
          {JSON.stringify(proposal.recommendation, null, 2)}
        </pre>
      </div>

      {proposal.status === "PENDING_APPROVAL" && (onApprove || onReject) && (
        <div className="flex items-center gap-2">
          <button className="btn-primary" onClick={onApprove} disabled={busy}>
            ✓ Approve & write to IVP
          </button>
          <button className="btn-ghost" onClick={onReject} disabled={busy}>
            Reject
          </button>
          <div className="ml-auto text-xs text-slate-400">
            Requires analyst sign-off · audit trail captured
          </div>
        </div>
      )}

      {proposal.status !== "PENDING_APPROVAL" && (
        <div className="text-xs text-slate-400">
          Decided by <span className="text-slate-200">{proposal.analyst ?? "—"}</span>
          {proposal.decided_at && (
            <> at {new Date(proposal.decided_at).toLocaleString()}</>
          )}
          {proposal.analyst_comment && (
            <div className="mt-1 italic">“{proposal.analyst_comment}”</div>
          )}
        </div>
      )}
    </div>
  );
}

function ConfidenceBadge({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const tone =
    pct >= 90
      ? "bg-emerald-500/10 text-emerald-300 border border-emerald-400/20"
      : pct >= 75
        ? "bg-sky-500/10 text-sky-300 border border-sky-400/20"
        : "bg-amber-500/10 text-amber-300 border border-amber-400/20";
  return <span className={`pill ${tone}`}>{pct}% confidence</span>;
}
