import Link from "next/link";
import { ChevronRightIcon } from "@/components/common/Icons";
import { Logo } from "@/components/common/Logo";
import { NoticeCard } from "@/components/cards/NoticeCard";
import { OnAirBanner } from "@/components/cards/OnAirBanner";
import { PlaylistSongItem } from "@/components/cards/PlaylistSongItem";
import { ShortcutGrid } from "@/components/cards/ShortcutGrid";
import { Card } from "@/components/common/Card";
import { EmptyState } from "@/components/common/States";
import { SectionTitle } from "@/components/common/PageHeader";
import { AutoRefresh } from "@/components/layout/AutoRefresh";
import { getNextBroadcast, getNextChangeAt, getOnAir, getTodayBroadcasts } from "@/lib/broadcast/resolveStatus";
import { groupPlaylists } from "@/lib/playlist/group";
import { getBroadcasts, getPlaylists, getPublicNotices, getPublicSettings } from "@/lib/supabase/queries";
import { safeInstagramUrl } from "@/lib/security/safeExternalUrl";
import { formatKstDate, formatKstDateEn, getKstNow } from "@/lib/time/kst";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const now = new Date();
  const kst = getKstNow(now);
  const [settings, broadcasts, playlists, notices] = await Promise.all([
    getPublicSettings(),
    getBroadcasts(),
    getPlaylists(60),
    getPublicNotices(5),
  ]);

  const today = getTodayBroadcasts(broadcasts, now);
  const onAir = getOnAir(broadcasts, now);
  const next = getNextBroadcast(broadcasts, now);
  const nextChange = getNextChangeAt(broadcasts, now);
  const { featured } = groupPlaylists(playlists, kst.date);

  return (
    <div className="space-y-6">
      <AutoRefresh nextChangeDelayMs={nextChange ? nextChange - kst.epochMs : null} />

      <header>
        <div className="flex items-center justify-between">
          {/* 폰(640px 미만)에서는 32px, 그 이상은 36px */}
          <Logo height={36} priority className="h-8 w-auto sm:h-9" />
          <div className="flex flex-col items-end">
            <span className="font-mono text-caption font-semibold tracking-wide text-muted">{formatKstDateEn(kst.date)}</span>
            {/* 방송국원용: 이미 로그인돼 있으면 관리자 화면, 아니면 로그인 화면으로 (proxy 가 판단) */}
            <Link href="/admin" prefetch={false} className="-mr-1 inline-flex min-h-8 items-center gap-0.5 px-1 text-caption font-semibold text-muted hover:text-brand">
              Staff
              <ChevronRightIcon aria-hidden="true" width={14} height={14} />
            </Link>
          </div>
        </div>
        <h1 className="mt-5 text-[1.75rem] font-extrabold leading-tight tracking-tight">{settings.welcome_message || "오늘도 IHBS와 함께해요!"}</h1>
      </header>

      <OnAirBanner nowMs={kst.epochMs} onAir={onAir} next={next} hadToday={today.length > 0} todayDate={kst.date} />


      <section>
        <SectionTitle eyebrow="Notice" action={<Link href="/notices" className="text-caption font-semibold text-brand">전체 보기</Link>}>공지 · 안내</SectionTitle>
        {notices.length ? (
          <div className="space-y-2">
            {notices.map((n) => (
              <NoticeCard key={n.id} notice={n} />
            ))}
          </div>
        ) : (
          <EmptyState title="새 공지가 없어요" />
        )}
      </section>

      <section>
        <SectionTitle eyebrow="Quick">바로가기</SectionTitle>
        <ShortcutGrid instagramUrl={safeInstagramUrl(settings.instagram_url)} />
      </section>

      <section>
        <SectionTitle eyebrow="Playlist" action={<Link href="/playlist" className="text-caption font-semibold text-brand">전체 보기</Link>}>
          {featured?.isToday === false ? "지난 방송 플레이리스트" : "오늘의 플레이리스트"}
        </SectionTitle>
        {featured ? (
          <Card className="p-2">
            {!featured.isToday && <p className="px-3 pt-2 text-caption text-muted">{formatKstDate(featured.date)} 방송</p>}
            <ul className="divide-y divide-line">
              {featured.items.slice(0, 5).map((item, i) => (
                <PlaylistSongItem key={item.id} item={item} index={i} />
              ))}
            </ul>
          </Card>
        ) : (
          <EmptyState title="등록된 플레이리스트가 없어요" />
        )}
      </section>

    </div>
  );
}
