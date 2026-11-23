import type { ResolvedOccurrence } from "@/lib/broadcast/resolveStatus";
import { formatDuration, formatKstClock, nextBroadcastWhen } from "@/lib/time/kst";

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
      <section aria-label="현재 방송 상태" className="rounded-card bg-brand px-5 py-[1.375rem] text-white">
        <div className="flex items-center justify-between gap-3">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-onair px-2.5 py-1 text-[0.875rem] font-black tracking-widest">
            <span className="onair-dot size-2 rounded-full bg-white" aria-hidden="true" />
            ON AIR
          </p>
          <p className="font-mono text-[0.875rem] text-white/70">
            {formatKstClock(onAir.startMs)} — {formatKstClock(onAir.endMs)}
          </p>
        </div>
        <h2 className="mt-3 text-[1.5rem] leading-tight tracking-[-0.02em] font-bold">{b.corner_name || b.title}</h2>
        {b.host && <p className="text-[0.875rem] text-white/75">아나운서 {b.host}</p>}
        <p className="mt-4 text-3xl font-bold tabular-nums">
          {formatDuration(onAir.endMs - nowMs)} <span className="text-[1.0625rem] font-medium text-white/75">남음</span>
        </p>
        {/* 진행 막대: 페이지를 연 시점 기준 (상태가 바뀌면 자동 새로 고침) */}
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/20" aria-hidden="true">
          <div className="h-full rounded-full bg-white" style={{ width: `${done}%` }} />
        </div>
        <p className="mt-2 text-right font-mono text-[0.875rem] text-white/70">{formatKstClock(onAir.endMs)} 종료</p>
      </section>
    );
  }

  // A안: 코너명이 큰 글씨, 언제 하는지는 위 작은 라벨 (1시간 안이면 'N분 후'를 강조)
  const when = next ? nextBroadcastWhen(next.date, todayDate, next.msUntilStart) : null;
  return (
    <section aria-label="현재 방송 상태" className="rounded-card bg-brand px-5 py-[1.375rem] text-white">
      {next && when ? (
        <>
          <p className="text-[0.875rem] font-bold text-white/80">
            다음 방송 · <span className={when.soon ? "text-[#ffb4b0]" : undefined}>{when.text}</span>
          </p>
          <h2 className="mt-1.5 text-[1.5rem] leading-tight tracking-[-0.02em] font-bold">{next.broadcast.corner_name || next.broadcast.title}</h2>
          <p className="mt-1 text-[0.875rem] text-white/75">
            <span className="font-mono">
              {formatKstClock(next.startMs)} — {formatKstClock(next.endMs)}
            </span>
            {next.broadcast.host && ` · 아나운서 ${next.broadcast.host}`}
          </p>
        </>
      ) : (
        <>
          <p className="text-[0.875rem] font-bold text-white/80">{hadToday ? "오늘 방송 종료" : "다음 방송"}</p>
          <p className="mt-1.5 text-[1.0625rem] opacity-90">예정된 방송이 없어요.</p>
        </>
      )}
    </section>
  );
}
