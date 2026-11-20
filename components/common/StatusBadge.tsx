import { STATUS_LABEL, type BroadcastStatus } from "@/lib/broadcast/resolveStatus";

const styles: Record<BroadcastStatus, string> = {
  on_air: "bg-onair text-white",
  scheduled: "bg-brand-soft text-brand",
  completed: "bg-background text-muted",
  cancelled: "bg-warning-soft text-warning",
};

export function StatusBadge({ status }: { status: BroadcastStatus }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-bold ${styles[status]}`}>
      {status === "on_air" && <span className="onair-dot size-1.5 rounded-full bg-white" aria-hidden="true" />}
      {status === "on_air" ? "ON AIR" : STATUS_LABEL[status]}
    </span>
  );
}
