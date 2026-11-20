import Link from "next/link";
import { BroadcastCard } from "@/components/cards/BroadcastCard";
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
import { safeInstagramUrl } from "@/lib/security/safeExternalUrl";
import { getBroadcasts, getPlaylists, getPublicNotices, getPublicSettings } from "@/lib/supabase/queries";
import { formatKstDate, getKstNow } from "@/lib/time/kst";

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

      <header className="flex items-center justify-between">
        <div>
          <p className="flex items-center gap-2">
            <span className="rounded-md bg-brand px-2 py-1 text-caption font-black text-white">IHBS</span>
            <span className="text-caption font-semibold text-muted">{formatKstDate(kst.date)}</span>
          </p>
          <h1 className="mt-2 text-title font-bold">{settings.welcome_message || "오늘도 IHBS와 함께해요!"}</h1>
        </div>
      </header>

      <OnAirBanner nowMs={kst.epochMs} onAir={onAir} next={next} hadToday={today.length > 0} todayDate={kst.date} />

      <ShortcutGrid instagramUrl={safeInstagramUrl(settings.instagram_url)} />

      <section>
        <SectionTitle action={<Link href="/broadcast" className="text-caption font-semibold text-brand">편성표</Link>}>
          오늘의 방송
        </SectionTitle>
        {today.length ? (
          <div className="space-y-3">
            {today.map((o) => (
              <BroadcastCard key={`${o.broadcast.id}-${o.date}`} broadcast={o.broadcast} status={o.status} showDescription={false} />
            ))}
          </div>
        ) : (
          <EmptyState title="오늘은 방송이 없어요" description="편성표에서 다음 방송을 확인해 보세요." />
        )}
      </section>

      <section>
        <SectionTitle action={<Link href="/playlist" className="text-caption font-semibold text-brand">전체 보기</Link>}>
          {featured?.isToday === false ? "지난 방송 플레이리스트" : "오늘의 플레이리스트"}
        </SectionTitle>
        {featured ? (
          <Card className="p-2">
            {!featured.isToday && <p className="px-3 pt-2 text-caption text-muted">{formatKstDate(featured.date)} 방송</p>}
            <ul>
              {featured.items.slice(0, 5).map((item, i) => (
                <PlaylistSongItem key={item.id} item={item} index={i} />
              ))}
            </ul>
          </Card>
        ) : (
          <EmptyState title="등록된 플레이리스트가 없어요" />
        )}
      </section>

      <section>
        <SectionTitle>공지 & 안내</SectionTitle>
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
        <SectionTitle>{settings.station_name || "IHBS"} 소개</SectionTitle>
        <Card>
          <p className="whitespace-pre-wrap text-body text-muted">
            {settings.station_description || "인하공업전문대학 교육방송국 IHBS입니다."}
          </p>
          {settings.lunch_broadcast_time && <p className="mt-2 text-caption text-muted">점심방송 · {settings.lunch_broadcast_time}</p>}
          {settings.contact_email && <p className="mt-1 text-caption text-muted">문의 · {settings.contact_email}</p>}
        </Card>
      </section>
    </div>
  );
}
