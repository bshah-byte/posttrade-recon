import { useEffect, useRef } from "react";
import type { TraceEvent } from "../types";

interface Props {
  events: TraceEvent[];
  running: boolean;
}

export function TraceViewer({ events, running }: Props) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [events.length]);

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/5 px-5 py-3">
        <div>
          <div className="text-sm font-semibold text-white">Agent trace</div>
          <div className="text-xs text-slate-400">
            Streamed from Bedrock AgentCore Runtime over WebSocket
          </div>
        </div>
        <div className="flex items-center gap-2">
          {running ? (
            <span className="pill bg-accent-500/10 text-accent-400 border border-accent-400/20">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-400 animate-pulse" /> Running
            </span>
          ) : events.length > 0 ? (
            <span className="pill bg-emerald-500/10 text-emerald-300 border border-emerald-400/20">
              Complete
            </span>
          ) : (
            <span className="pill bg-white/10 text-slate-300">Idle</span>
          )}
        </div>
      </div>
      <div className="max-h-[640px] overflow-y-auto px-5 py-4 space-y-3">
        {events.length === 0 && (
          <div className="text-sm text-slate-400 italic">
            Click <span className="text-white font-medium">Triage with AI</span> to start the
            orchestrator. Events will stream here.
          </div>
        )}
        {events.map((ev) => (
          <TraceRow key={ev.id} ev={ev} />
        ))}
        <div ref={endRef} />
      </div>
    </div>
  );
}

function TraceRow({ ev }: { ev: TraceEvent }) {
  const time = new Date(ev.ts).toLocaleTimeString();
  switch (ev.kind) {
    case "agent_start":
      return (
        <Row time={time} icon="🤖" tone="accent" title={ev.agent} subtitle={ev.message} />
      );
    case "thought":
      return (
        <Row
          time={time}
          icon="💭"
          tone="slate"
          title={`${ev.agent} reasoning`}
          subtitle={ev.text}
        />
      );
    case "tool_call":
      return (
        <Row
          time={time}
          icon="→"
          tone="violet"
          title={`MCP call · ${ev.server}.${ev.tool}`}
          json={ev.args}
        />
      );
    case "tool_result":
      return (
        <Row
          time={time}
          icon="←"
          tone="emerald"
          title={`MCP result · ${ev.server}.${ev.tool}`}
          json={ev.result}
        />
      );
    case "classification":
      return (
        <Row
          time={time}
          icon="🏷"
          tone="amber"
          title={`Classified as ${ev.cause}`}
          subtitle={ev.rationale}
        />
      );
    case "handoff":
      return (
        <Row time={time} icon="↪" tone="cyan" title={`Handoff → ${ev.to}`} subtitle={ev.break_id} />
      );
    case "specialist_proposal":
      return (
        <Row
          time={time}
          icon="📝"
          tone="cyan"
          title={`Specialist proposal · confidence ${(ev.proposal.confidence * 100).toFixed(0)}%`}
          subtitle={ev.proposal.rationale}
        />
      );
    case "final":
      return (
        <Row
          time={time}
          icon="✅"
          tone="emerald"
          title="Recommendation staged for analyst approval"
          subtitle={`${ev.proposal.proposal_id} · confidence ${(
            ev.proposal.confidence * 100
          ).toFixed(0)}%`}
        />
      );
    case "error":
      return <Row time={time} icon="⚠" tone="rose" title="Error" subtitle={ev.message} />;
  }
}

const tones: Record<string, string> = {
  accent: "border-accent-400/30 bg-accent-500/5",
  slate: "border-white/10 bg-white/5",
  violet: "border-violet-400/30 bg-violet-500/5",
  emerald: "border-emerald-400/30 bg-emerald-500/5",
  amber: "border-amber-400/30 bg-amber-500/5",
  cyan: "border-cyan-400/30 bg-cyan-500/5",
  rose: "border-rose-400/30 bg-rose-500/5",
};

interface RowProps {
  time: string;
  icon: string;
  tone: string;
  title: string;
  subtitle?: string;
  json?: unknown;
}

function Row({ time, icon, tone, title, subtitle, json }: RowProps) {
  return (
    <div className={`rounded-xl border ${tones[tone]} px-4 py-3`}>
      <div className="flex items-start gap-3">
        <div className="text-base leading-none mt-0.5">{icon}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="text-sm font-medium text-white truncate">{title}</div>
            <div className="text-[11px] text-slate-400 font-mono">{time}</div>
          </div>
          {subtitle && (
            <div className="text-xs text-slate-300 mt-1 leading-relaxed">{subtitle}</div>
          )}
          {json !== undefined && (
            <pre className="mt-2 text-[11px] font-mono text-slate-300 bg-black/30 rounded-md p-2 overflow-x-auto whitespace-pre-wrap break-all">
              {JSON.stringify(json, null, 2)}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
