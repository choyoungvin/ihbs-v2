import type { Metadata } from "next";
import { BroadcastCard } from "@/components/cards/BroadcastCard";
import { PageHeader, SectionTitle } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/States";
import { AutoRefresh } from "@/components/layout/AutoRefresh";
import { getNextChangeAt, getTodayBroadcasts, groupWeekly, occurrenceOn, statusAt } from "@/lib/broadcast/resolveStatus";
import { getBroadcasts } from "@/lib/supabase/queries";
import { addDays, formatKstDate, getKstNow, weekdayLabel } from "@/lib/time/kst";

export const metadata: Metadata = { title: "방송 편성표" };
export const dynamic = "force-dynamic";

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export default async function BroadcastPage() {
  const now = new Date();
  const kst = getKstNow(now);
  const broadcasts = await getBroadcasts();
  const today = getTodayBroadcasts(broadcasts, now);
  const weekly = groupWeekly(broadcasts);
  const nextChange = getNextChangeAt(broadcasts, now);

  // 앞으로 14일 안의 특별 편성(date 유형), 오늘 제외
  const special = broadcasts
    .filter((b) => b.schedule_type === "date" && b.broadcast_date! > kst.date && b.broadcast_date! <= addDays(kst.date, 14))
    .sort((a, b) => (a.broadcast_date! < b.broadcast_date! ? -1 : 1));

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

      {special.length > 0 && (
        <>
          <SectionTitle eyebrow="Special">다가오는 특별 편성</SectionTitle>
          <div className="space-y-3">
            {special.map((b) => {
              const occ = occurrenceOn(b, b.broadcast_date!)!;
              return (
                <div key={b.id}>
                  <p className="mb-1 text-caption font-semibold text-muted">{formatKstDate(b.broadcast_date!)}</p>
                  <BroadcastCard broadcast={b} status={statusAt(occ, kst.epochMs)} />
                </div>
              );
            })}
          </div>
        </>
      )}

      <SectionTitle eyebrow="Weekly">주간 편성표</SectionTitle>
      <div className="space-y-5">
        {WEEK_ORDER.map((day) => {
          const list = weekly.get(day) ?? [];
          const isToday = day === kst.dayOfWeek;
          return (
            <section key={day} aria-label={`${weekdayLabel(day)}요일`}>
              <h3 className={`mb-2 text-caption font-bold ${isToday ? "text-brand" : "text-muted"}`}>
                {weekdayLabel(day)}요일{isToday && " · 오늘"}
              </h3>
              {list.length ? (
                <div className="space-y-2">
                  {list.map((b) => (
                    <BroadcastCard key={b.id} broadcast={b} showDescription={false} />
                  ))}
                </div>
              ) : (
                <p className="rounded-control bg-surface px-4 py-3 text-caption text-muted">방송 없음</p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
