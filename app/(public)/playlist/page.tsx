import type { Metadata } from "next";
import { PlaylistSongItem } from "@/components/cards/PlaylistSongItem";
import { Card } from "@/components/common/Card";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/States";
import { groupPlaylists } from "@/lib/playlist/group";
import { getPlaylists } from "@/lib/supabase/queries";
import { formatKstDate, getKstDateString } from "@/lib/time/kst";

export const metadata: Metadata = { title: "플레이리스트" };
export const dynamic = "force-dynamic";

export default async function PlaylistPage() {
  const today = getKstDateString();
  const { groups } = groupPlaylists(await getPlaylists(), today);

  return (
    <div>
      <PageHeader title="점심방송 플레이리스트" description="곡 제목을 누르면 유튜브로 이동해요." />
      {groups.length === 0 ? (
        <EmptyState title="등록된 플레이리스트가 없어요" />
      ) : (
        <div className="space-y-6">
          {groups.map((g) => {
            const isToday = g.date === today;
            const hosts = [...new Set(g.items.map((i) => i.host).filter(Boolean))].join(", ");
            return (
              <section key={g.date} aria-label={`${formatKstDate(g.date)} 플레이리스트`}>
                <div className="mb-2 flex items-center gap-2">
                  {isToday && <span className="rounded-full bg-brand px-2 py-0.5 text-caption font-bold text-white">오늘</span>}
                  <h2 className="text-body font-bold">{formatKstDate(g.date)}</h2>
                </div>
                <Card className={`p-2 ${isToday ? "ring-2 ring-brand" : ""}`}>
                  {(g.title || hosts) && (
                    <p className="px-3 pt-2 text-caption text-muted">
                      {g.title}
                      {g.title && hosts && " · "}
                      {hosts && `담당 ${hosts}`}
                    </p>
                  )}
                  <ul>
                    {g.items.map((item, i) => (
                      <PlaylistSongItem key={item.id} item={item} index={i} />
                    ))}
                  </ul>
                </Card>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
