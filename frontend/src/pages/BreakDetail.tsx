import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, openTriageStream } from "../api";
import { TraceViewer } from "../components/TraceViewer";
import { RecommendationCard } from "../components/RecommendationCard";
import { SourcePill } from "../components/SourcePill";
import { StatusPill } from "../components/StatusPill";
import type { Proposal, TradeBreak, TraceEvent } from "../types";

export default function BreakDetail() {
  const { id } = useParams<{ id: string }>();
  const [trade, setTrade] = useState<TradeBreak | null>(null);
  const [events, setEvents] = useState<TraceEvent[]>([]);
  const [running, setRunning] = useState(false);
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [busy, setBusy] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!id) return;
    api.getBreak(id).then(setTrade);
  }, [id]);

  function startTriage() {
    if (!id) return;
    setEvents([]);
    setProposal(null);
    setRunning(true);
    const ws = openTriageStream(
      id,
      (raw) => {
        const ev = raw as TraceEvent;
        setEvents((prev) => [...prev, ev]);
        if (ev.kind === "final") {
          setProposal(ev.proposal);
        }
      },
      () => setRunning(false),
    );
    wsRef.current = ws;
  }

  useEffect(() => {
    return () => wsRef.current?.close();
  }, []);

  async function decide(decision: "APPROVE" | "REJECT") {
    if (!proposal) return;
    setBusy(true);
    try {
      const updated = await api.decide(
        proposal.proposal_id,
        decision,
        "demo.analyst@verition.com",
        decision === "APPROVE" ? "Looks correct, applying." : "Disagree with classification.",
      );
      setProposal(updated);
      if (id) {
        const fresh = await api.getBreak(id);
        setTrade(fresh);
      }
    } finally {
      setBusy(false);
    }
  }

  if (!trade) {
    return <div className="text-slate-400">Loading break…</div>;
  }

  const notional = trade.trade.quantity * trade.trade.price;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 text-sm text-slate-400">
        <Link to="/" className="hover:text-white">
          ← Breaks
        </Link>
        <span>/</span>
        <span className="text-slate-200 font-mono">{trade.break_id}</span>
      </div>

      <div className="card p-5">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-semibold text-white">{trade.trade.instrument_hint}</h1>
              <SourcePill source={trade.source_system} />
              <StatusPill status={trade.status} />
              <span className="pill bg-white/10 text-slate-200">{trade.break_type}</span>
            </div>
            <div className="text-sm text-slate-300 mt-2 max-w-3xl">{trade.raw_error}</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="btn-primary"
              onClick={startTriage}
              disabled={running || trade.status === "RESOLVED"}
            >
              {running ? "Triaging…" : "⚡ Triage with AI"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <Field label="Trade ID" value={trade.trade.trade_id} mono />
          <Field
            label="Side / Qty"
            value={`${trade.trade.side} ${trade.trade.quantity.toLocaleString()}`}
          />
          <Field
            label="Price"
            value={`${trade.trade.price.toFixed(2)} ${trade.trade.currency}`}
          />
          <Field
            label="Notional"
            value={`${notional.toLocaleString(undefined, { maximumFractionDigits: 0 })} ${trade.trade.currency}`}
          />
          <Field label="Trade date" value={trade.trade.trade_date} />
          <Field label="Settle date" value={trade.trade.settle_date} />
          <Field label="Counterparty" value={trade.trade.counterparty} />
          <Field label="Portfolio" value={trade.trade.portfolio} />
          <Field label="ISIN supplied" value={trade.trade.isin_supplied ?? "—"} mono />
          {trade.trade.cusip_supplied && (
            <Field label="CUSIP supplied" value={trade.trade.cusip_supplied} mono />
          )}
          <Field label="Captured at" value={new Date(trade.captured_at).toLocaleString()} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3">
          <TraceViewer events={events} running={running} />
        </div>
        <div className="lg:col-span-2 space-y-4">
          {proposal ? (
            <RecommendationCard
              proposal={proposal}
              onApprove={() => decide("APPROVE")}
              onReject={() => decide("REJECT")}
              busy={busy}
            />
          ) : (
            <div className="card p-5 text-sm text-slate-400">
              <div className="text-white font-semibold mb-2">Recommendation</div>
              The orchestrator and specialist agents will produce a concrete proposal here. The
              analyst approves before any write-back to the IVP Security Master.
            </div>
          )}
          <Pipeline />
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-slate-400">{label}</div>
      <div className={`text-sm text-slate-100 mt-0.5 ${mono ? "font-mono" : ""}`}>{value}</div>
    </div>
  );
}

function Pipeline() {
  const stages = [
    { name: "Orchestrator", desc: "Pulls context, sub-classifies cause" },
    { name: "Specialist", desc: "One of 6: missing record, timing race, split, spinoff, merger, ID mismatch" },
    { name: "Reference data", desc: "IVP Security Master + Bloomberg via MCP" },
    { name: "Approval", desc: "Human-in-the-loop with full audit" },
  ];
  return (
    <div className="card p-5">
      <div className="text-sm font-semibold text-white mb-3">Pipeline</div>
      <ol className="space-y-3">
        {stages.map((s, i) => (
          <li key={s.name} className="flex items-start gap-3">
            <div className="h-6 w-6 rounded-full bg-accent-500/20 border border-accent-400/30 grid place-items-center text-[11px] font-semibold text-accent-300">
              {i + 1}
            </div>
            <div className="flex-1">
              <div className="text-sm text-white">{s.name}</div>
              <div className="text-xs text-slate-400">{s.desc}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
