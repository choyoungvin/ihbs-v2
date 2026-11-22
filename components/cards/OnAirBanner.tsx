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
    return (
      <section aria-label="현재 방송 상태" className="rounded-card bg-brand p-5 text-white shadow-card">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-onair px-2.5 py-1 text-caption font-black tracking-widest">
          <span className="onair-dot size-2 rounded-full bg-white" aria-hidden="true" />
          ON AIR
        </p>
        <h2 className="mt-2 text-title font-bold">{b.title}</h2>
        {b.host && <p className="text-body opacity-90">진행 {b.host}</p>}
        <p className="mt-4 text-3xl font-bold tabular-nums">
          {formatDuration(onAir.endMs - nowMs)} <span className="text-body font-medium opacity-90">남음</span>
        </p>
        <p className="text-caption opacity-90">{formatKstClock(onAir.endMs)} 종료</p>
      </section>
    );
  }

  const nextIsToday = next?.date === todayDate;
  return (
    <section aria-label="현재 방송 상태" className="rounded-card bg-brand p-5 text-white shadow-card">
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
          <h2 className="mt-1 text-title font-bold">{next.broadcast.title}</h2>
          <p className="text-caption opacity-90">
            {formatKstClock(next.startMs)} ~ {formatKstClock(next.endMs)}
            {next.broadcast.host && ` · 진행 ${next.broadcast.host}`}
          </p>
        </>
      ) : (
        <p className="mt-2 text-body opacity-90">예정된 방송이 없습니다.</p>
      )}
    </section>
  );
}
