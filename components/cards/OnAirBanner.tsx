import type { ResolvedOccurrence } from "@/lib/broadcast/resolveStatus";
import { formatDuration, formatKstClock, formatKstDate } from "@/lib/time/kst";

type Props = {
  nowMs: number;
  onAir: ResolvedOccurrence | null;
  next: (ResolvedOccurrence & { msUntilStart: number }) | null;
  hadToday: boolean;
  todayDate: string;
};

/** 홈 최상단 방송 상태 배너 (서버 시각 기준 계산 결과만 표시) */
export function OnAirBanner({ nowMs, onAir, next, hadToday, todayDate }: Props) {
  if (onAir) {
    const b = onAir.broadcast;
    const total = onAir.endMs - onAir.startMs;
    const done = total > 0 ? Math.min(100, Math.max(0, ((nowMs - onAir.startMs) / total) * 100)) : 0;
    return (
      <section aria-label="현재 방송 상태" className="rounded-card bg-brand p-5 text-white">
        <div className="flex items-center justify-between gap-3">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-onair px-2.5 py-1 text-caption font-black tracking-widest">
            <span className="onair-dot size-2 rounded-full bg-white" aria-hidden="true" />
            ON AIR
          </p>
          <p className="font-mono text-caption text-white/70">
            {formatKstClock(onAir.startMs)} — {formatKstClock(onAir.endMs)}
          </p>
        </div>
        <h2 className="mt-3 text-title font-bold">{b.corner_name || b.title}</h2>
        {b.host && <p className="text-caption text-white/75">아나운서 {b.host}</p>}
        <p className="mt-4 text-3xl font-bold tabular-nums">
          {formatDuration(onAir.endMs - nowMs)} <span className="text-body font-medium text-white/75">남음</span>
        </p>
        {/* 진행 막대: 페이지를 연 시점 기준 (상태가 바뀌면 자동 새로 고침) */}
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/20" aria-hidden="true">
          <div className="h-full rounded-full bg-white" style={{ width: `${done}%` }} />
        </div>
        <p className="mt-2 text-right font-mono text-caption text-white/70">{formatKstClock(onAir.endMs)} 종료</p>
      </section>
    );
  }

  const nextIsToday = next?.date === todayDate;
  return (
    <section aria-label="현재 방송 상태" className="rounded-card bg-brand p-5 text-white">
      <p className="text-caption font-bold opacity-80">
        {nextIsToday ? "다음 방송" : hadToday ? "오늘 방송 종료" : "오늘은 방송이 없어요"}
      </p>
      {next ? (
        <>
          {nextIsToday ? (
            <p className="mt-2 text-3xl font-bold tabular-nums">{formatDuration(next.msUntilStart)} 후</p>
          ) : (
            <p className="mt-2 text-body font-semibold opacity-90">다음 방송 · {formatKstDate(next.date)}</p>
          )}
          <h2 className="mt-1 text-title font-bold">{next.broadcast.corner_name || next.broadcast.title}</h2>
          <p className="mt-1 text-caption text-white/75">
            <span className="font-mono">
              {formatKstClock(next.startMs)} — {formatKstClock(next.endMs)}
            </span>
            {next.broadcast.host && ` · 아나운서 ${next.broadcast.host}`}
          </p>
        </>
      ) : (
        <p className="mt-2 text-body opacity-90">예정된 방송이 없습니다.</p>
      )}
    </section>
  );
}
