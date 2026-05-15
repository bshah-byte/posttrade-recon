interface Props {
  status: string;
}

const styles: Record<string, string> = {
  OPEN: "bg-amber-500/10 text-amber-300 border border-amber-400/20",
  IN_REVIEW: "bg-sky-500/10 text-sky-300 border border-sky-400/20",
  RESOLVED: "bg-emerald-500/10 text-emerald-300 border border-emerald-400/20",
  REJECTED: "bg-rose-500/10 text-rose-300 border border-rose-400/20",
  PENDING_APPROVAL: "bg-sky-500/10 text-sky-300 border border-sky-400/20",
  APPROVED: "bg-emerald-500/10 text-emerald-300 border border-emerald-400/20",
};

export function StatusPill({ status }: Props) {
  return (
    <span className={`pill ${styles[status] ?? "bg-white/10 text-slate-200"}`}>
      {status.replaceAll("_", " ")}
    </span>
  );
}
