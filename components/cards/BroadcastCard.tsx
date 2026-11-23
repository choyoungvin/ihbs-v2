import { StatusBadge } from "@/components/common/StatusBadge";
import type { BroadcastStatus } from "@/lib/broadcast/resolveStatus";
import type { Broadcast } from "@/types/database";

export function BroadcastCard({ broadcast: b, status }: { broadcast: Broadcast; status?: BroadcastStatus }) {
  const onAir = status === "on_air";
  return (
    <article className={`rounded-card bg-surface p-4 shadow-card ${onAir ? "ring-2 ring-onair" : ""} ${status === "completed" || status === "cancelled" ? "opacity-75" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-body font-bold">{b.corner_name || b.title}</h3>
          {b.host && <p className="text-caption text-muted">아나운서 {b.host}</p>}
        </div>
        {status && <StatusBadge status={status} />}
      </div>
    </article>
  );
}
