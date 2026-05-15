import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import type { TradeBreak } from "../types";
import { SourcePill } from "../components/SourcePill";
import { StatusPill } from "../components/StatusPill";

export default function Dashboard() {
  const [items, setItems] = useState<TradeBreak[]>([]);
  const [filter, setFilter] = useState<"ALL" | "OPEN" | "RESOLVED">("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .listBreaks()
      .then((res) => setItems(res.items))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => (filter === "ALL" ? items : items.filter((b) => b.status === filter)),
    [items, filter],
  );

  const stats = useMemo(() => {
    const open = items.filter((b) => b.status === "OPEN").length;
    const resolved = items.filter((b) => b.status === "RESOLVED").length;
    const sources = new Set(items.map((b) => b.source_system));
    return { total: items.length, open, resolved, sources: sources.size };
  }, [items]);

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-wider text-accent-400 font-semibold">
          Pilot · Security Not Found
        </div>
        <h1 className="text-2xl font-semibold text-white mt-1">Trade break dashboard</h1>
        <p className="text-sm text-slate-400 mt-1 max-w-3xl">
          Reconciliation breaks from Calypso, Geneva, and Aladdin land here. The agentic AI
          orchestrator triages each break end to end against the IVP Security Master and Bloomberg,
          then stages a proposal for analyst approval.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Stat label="Total breaks today" value={stats.total} />
        <Stat label="Open" value={stats.open} tone="amber" />
        <Stat label="Resolved (HITL)" value={stats.resolved} tone="emerald" />
        <Stat label="Source systems" value={stats.sources} />
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/5">
          <div className="text-sm font-semibold text-white">Today's breaks</div>
          <div className="flex items-center gap-1 text-xs">
            {(["ALL", "OPEN", "RESOLVED"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-md transition-colors ${
                  filter === f
                    ? "bg-white/10 text-white"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-slate-400 bg-white/[0.03]">
              <tr>
                <th className="px-5 py-3">Break</th>
                <th className="px-5 py-3">Source</th>
                <th className="px-5 py-3">Instrument</th>
                <th className="px-5 py-3">Trade</th>
                <th className="px-5 py-3 text-right">Notional</th>
                <th className="px-5 py-3">Captured</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td className="px-5 py-6 text-slate-400" colSpan={8}>
                    Loading…
                  </td>
                </tr>
              )}
              {!loading &&
                filtered.map((b) => {
                  const notional = b.trade.quantity * b.trade.price;
                  return (
                    <tr
                      key={b.break_id}
                      className="border-t border-white/5 hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="px-5 py-3 font-mono text-xs text-white">{b.break_id}</td>
                      <td className="px-5 py-3">
                        <SourcePill source={b.source_system} />
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-white">{b.trade.instrument_hint}</div>
                        <div className="text-xs text-slate-400 font-mono">
                          {b.trade.isin_supplied}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-slate-200">{b.trade.trade_id}</div>
                        <div className="text-xs text-slate-400">
                          {b.trade.side} · {b.trade.portfolio}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-slate-200">
                        {notional.toLocaleString(undefined, {
                          maximumFractionDigits: 0,
                        })}{" "}
                        <span className="text-slate-500">{b.trade.currency}</span>
                      </td>
                      <td className="px-5 py-3 text-slate-300 text-xs">
                        {new Date(b.captured_at).toLocaleString()}
                      </td>
                      <td className="px-5 py-3">
                        <StatusPill status={b.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link to={`/breaks/${b.break_id}`} className="btn-ghost py-1 px-3">
                          Open →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td className="px-5 py-8 text-slate-400 text-center" colSpan={8}>
                    No breaks match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  tone = "slate",
}: {
  label: string;
  value: number;
  tone?: "slate" | "amber" | "emerald";
}) {
  const tones: Record<string, string> = {
    slate: "text-white",
    amber: "text-amber-300",
    emerald: "text-emerald-300",
  };
  return (
    <div className="card p-5">
      <div className="text-xs uppercase tracking-wide text-slate-400">{label}</div>
      <div className={`text-3xl font-semibold mt-1 ${tones[tone]}`}>{value}</div>
    </div>
  );
}
