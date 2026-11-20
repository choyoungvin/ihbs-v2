import Link from "next/link";
import { Card } from "@/components/common/Card";
import { PageHeader, SectionTitle } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { AutoRefresh } from "@/components/layout/AutoRefresh";
import { getNextChangeAt, getTodayBroadcasts } from "@/lib/broadcast/resolveStatus";
import { isSuperAdmin } from "@/lib/auth/permissions";
import { requireStaffPage } from "@/lib/auth/session";
import { getDashboardCounts, listBroadcasts } from "@/lib/supabase/adminQueries";
import { formatKstDate, formatTime, getKstNow } from "@/lib/time/kst";

function Stat({ label, value, href, highlight }: { label: string; value: string | number; href: string; highlight?: boolean }) {
  return (
    <Link href={href} className={`touch-target block rounded-card bg-surface p-4 shadow-card active:scale-[0.98] ${highlight ? "ring-2 ring-onair" : ""}`}>
      <p className="text-caption text-muted">{label}</p>
      <p className={`mt-1 text-title font-bold ${highlight ? "text-onair" : ""}`}>{value}</p>
    </Link>
  );
}

export default async function AdminDashboardPage() {
  const profile = await requireStaffPage();
  const now = new Date();
  const kst = getKstNow(now);
  const superAdmin = isSuperAdmin(profile);
  const [broadcasts, counts] = await Promise.all([listBroadcasts(), getDashboardCounts(superAdmin, kst.date)]);
  const today = getTodayBroadcasts(broadcasts, now);
  const nextChange = getNextChangeAt(broadcasts, now);

  return (
    <div>
      <AutoRefresh nextChangeDelayMs={nextChange ? nextChange - kst.epochMs : null} />
      <PageHeader title="대시보드" description={`${formatKstDate(kst.date)} · 한국 시간 기준`} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <Stat label="미확인 사연" value={counts.pendingStories} href="/admin/stories?status=pending" highlight={counts.pendingStories > 0} />
        <Stat label="미확인 신청곡" value={counts.pendingSongs} href="/admin/song-requests?status=pending" highlight={counts.pendingSongs > 0} />
        <Stat label="오늘 플레이리스트" value={counts.todayPlaylist ? "등록됨" : "미등록"} href="/admin/playlists?new=1" highlight={!counts.todayPlaylist && today.length > 0} />
        <Stat label="등록된 방송" value={counts.broadcasts} href="/admin/schedules" />
        <Stat label="등록된 대본" value={counts.scripts} href="/admin/scripts" />
        <Stat label="방송국원" value={counts.members} href={superAdmin ? "/admin/members?tab=active" : "/admin"} />
        {superAdmin && <Stat label="승인 대기" value={counts.pendingMembers} href="/admin/members?tab=pending" highlight={counts.pendingMembers > 0} />}
      </div>

      <SectionTitle>오늘의 방송</SectionTitle>
      {today.length ? (
        <Card className="divide-y divide-line p-0">
          {today.map((o) => (
            <div key={`${o.broadcast.id}-${o.date}`} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-body font-semibold">{o.broadcast.title}</p>
                <p className="text-caption text-muted">
                  {formatTime(o.broadcast.broadcast_time)} ~ {formatTime(o.broadcast.end_time)}
                  {o.broadcast.host && ` · ${o.broadcast.host}`}
                </p>
              </div>
              <StatusBadge status={o.status} />
            </div>
          ))}
        </Card>
      ) : (
        <EmptyState title="오늘은 방송이 없어요" action={<Link href="/admin/schedules?new=1" className="text-caption font-semibold text-brand">방송 추가하기</Link>} />
      )}
    </div>
  );
}
