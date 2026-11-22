import type { Metadata } from "next";
import { BroadcastCard } from "@/components/cards/BroadcastCard";
import { PageHeader, SectionTitle } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/States";
import { AutoRefresh } from "@/components/layout/AutoRefresh";
import { getNextChangeAt, getTodayBroadcasts, occurrenceOn, statusAt } from "@/lib/broadcast/resolveStatus";
import { getBroadcasts } from "@/lib/supabase/queries";
import { dayOfWeekOf, formatKstDate, getKstNow, weekdayDatesOf } from "@/lib/time/kst";

export const metadata: Metadata = { title: "방송 편성표" };
export const dynamic = "force-dynamic";

export default async function BroadcastPage() {
  const now = new Date();
  const kst = getKstNow(now);
  const broadcasts = await getBroadcasts();
  const today = getTodayBroadcasts(broadcasts, now);
  const nextChange = getNextChangeAt(broadcasts, now);

  // 이번 주 월~금 (주말엔 다음 주) 날짜별 실제 편성: 매주 반복 + 날짜 지정 방송 모두
  const week = weekdayDatesOf(kst.date).map((date) => ({
    date,
    list: broadcasts
      .map((b) => occurrenceOn(b, date))
      .filter((o) => o !== null)
      .sort((a, b) => a.startMs - b.startMs),
  }));
  const weekEnd = week[4].date;
  // 이번 주 뒤의 날짜 지정 방송 (다음 주 이후 미리 보기, 주말 제외)
  const special = broadcasts
    .filter((b) => b.schedule_type === "date" && b.broadcast_date! > weekEnd && ![0, 6].includes(dayOfWeekOf(b.broadcast_date!)))
    .sort((a, b) => (a.broadcast_date! < b.broadcast_date! ? -1 : 1))
    .slice(0, 10);

  return (
    <div>
      <AutoRefresh nextChangeDelayMs={nextChange ? nextChange - kst.epochMs : null} />
      <PageHeader eyebrow="Schedule" title="방송 편성표" description={formatKstDate(kst.date)} />

      <SectionTitle eyebrow="Today">오늘의 방송</SectionTitle>
      {today.length ? (
        <div className="space-y-3">
          {today.map((o) => (
            <BroadcastCard key={`${o.broadcast.id}-${o.date}`} broadcast={o.broadcast} status={o.status} />
          ))}
        </div>
      ) : (
        <EmptyState title="오늘은 방송이 없어요" />
      )}

      <SectionTitle eyebrow="Weekly">{week[0].date > kst.date ? "다음 주 편성표" : "이번 주 편성표"}</SectionTitle>
      <div className="space-y-5">
        {week.map(({ date, list }) => {
          const isToday = date === kst.date;
          return (
            <section key={date} aria-label={formatKstDate(date)}>
              <h3 className={`mb-2 text-caption font-bold ${isToday ? "text-brand" : "text-muted"}`}>
                {formatKstDate(date)}
                {isToday && " · 오늘"}
              </h3>
              {list.length ? (
                <div className="space-y-2">
                  {list.map((o) => (
                    <BroadcastCard key={o.broadcast.id} broadcast={o.broadcast} status={statusAt(o, kst.epochMs)} showDescription={false} />
                  ))}
                </div>
              ) : (
                <p className="rounded-control bg-surface px-4 py-3 text-caption text-muted shadow-card">방송 없음</p>
              )}
            </section>
          );
        })}
      </div>

      {special.length > 0 && (
        <>
          <SectionTitle eyebrow="Upcoming">다가오는 방송</SectionTitle>
          <div className="space-y-3">
            {special.map((b) => {
              const occ = occurrenceOn(b, b.broadcast_date!)!;
              return (
                <div key={b.id}>
                  <p className="mb-1 text-caption font-semibold text-muted">{formatKstDate(b.broadcast_date!)}</p>
                  <BroadcastCard broadcast={b} status={statusAt(occ, kst.epochMs)} showDescription={false} />
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
