import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { AutoRefresh } from "@/components/layout/AutoRefresh";
import { getNextChangeAt, getTodayBroadcasts } from "@/lib/broadcast/resolveStatus";
import { isSuperAdmin } from "@/lib/auth/permissions";
import { requireStaffPage } from "@/lib/auth/session";
import { getDashboardCounts, listBroadcasts } from "@/lib/supabase/adminQueries";
import { formatKstDate, getKstNow } from "@/lib/time/kst";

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
      <PageHeader eyebrow="Dashboard" title={`안녕하세요, ${profile.name}님`} description={formatKstDate(kst.date)} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <Stat label="미확인 사연" value={counts.pendingStories} href="/admin/stories?status=pending" highlight={counts.pendingStories > 0} />
        <Stat label="미확인 신청곡" value={counts.pendingSongs} href="/admin/song-requests?status=pending" highlight={counts.pendingSongs > 0} />
        <Stat label="오늘 플레이리스트" value={counts.todayPlaylist ? "등록됨" : "미등록"} href="/admin/playlists?bulk=1" highlight={!counts.todayPlaylist && today.length > 0} />
        <Stat label="등록된 방송" value={counts.broadcasts} href="/admin/schedules" />
        <Stat label="등록된 대본" value={counts.scripts} href="/admin/scripts" />
        <Stat label="방송국원" value={counts.members} href={superAdmin ? "/admin/members?tab=regular" : "/admin"} />
        {superAdmin && <Stat label="승인 대기" value={counts.pendingMembers} href="/admin/members?tab=pending" highlight={counts.pendingMembers > 0} />}
      </div>
    </div>
  );
}
