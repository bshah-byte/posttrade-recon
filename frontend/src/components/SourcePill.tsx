interface Props {
  source: string;
}

const styles: Record<string, string> = {
  CALYPSO: "bg-violet-500/10 text-violet-300 border border-violet-400/20",
  GENEVA: "bg-cyan-500/10 text-cyan-300 border border-cyan-400/20",
  ALADDIN: "bg-orange-500/10 text-orange-300 border border-orange-400/20",
};

export function SourcePill({ source }: Props) {
  return (
    <span className={`pill ${styles[source] ?? "bg-white/10 text-slate-200"}`}>{source}</span>
  );
}
