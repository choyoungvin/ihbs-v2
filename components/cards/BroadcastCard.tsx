import { StatusBadge } from "@/components/common/StatusBadge";
import type { BroadcastStatus } from "@/lib/broadcast/resolveStatus";
import { formatTime } from "@/lib/time/kst";
import type { Broadcast } from "@/types/database";

export function BroadcastCard({ broadcast: b, status, showDescription = true }: { broadcast: Broadcast; status?: BroadcastStatus; showDescription?: boolean }) {
  const onAir = status === "on_air";
  return (
    <article className={`rounded-card bg-surface p-4 shadow-card ${onAir ? "ring-2 ring-onair" : ""} ${status === "completed" || status === "cancelled" ? "opacity-75" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-caption font-semibold text-muted">
            {formatTime(b.broadcast_time)} ~ {formatTime(b.end_time)}
            {b.corner_name && <span> · {b.corner_name}</span>}
          </p>
          <h3 className="mt-0.5 truncate text-body font-bold">{b.title}</h3>
          {b.host && <p className="text-caption text-muted">진행 {b.host}</p>}
        </div>
        {status && <StatusBadge status={status} />}
      </div>
      {showDescription && b.description && <p className="mt-2 whitespace-pre-wrap text-caption text-muted">{b.description}</p>}
    </article>
  );
}
