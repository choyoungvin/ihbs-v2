import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { FormCard } from "@/components/admin/FormCard";
import { Pagination } from "@/components/admin/Pagination";
import { PlaylistBulkForm } from "@/components/admin/PlaylistBulkForm";
import { PlaylistForm } from "@/components/admin/PlaylistForm";
import { LinkButton } from "@/components/common/Button";
import { EmptyState } from "@/components/common/States";
import { parsePage } from "@/lib/admin/pagination";
import { playlistSongUrl } from "@/lib/security/safeExternalUrl";
import { getPlaylistItem, listPlaylistDays } from "@/lib/supabase/adminQueries";
import { formatKstDate, getKstDateString } from "@/lib/time/kst";
import { deletePlaylistItem } from "./actions";

export const metadata: Metadata = { title: "플레이리스트" };

export default async function AdminPlaylistsPage({ searchParams }: PageProps<"/admin/playlists">) {
  const { edit, bulk, msg, page: rawPage } = await searchParams;
  const today = getKstDateString();
  const [days, editing] = await Promise.all([listPlaylistDays(parsePage(rawPage)), typeof edit === "string" ? getPlaylistItem(edit) : null]);

  return (
    <div>
      <AdminHeader
        title="플레이리스트"
        description="날짜별로 묶어 최신 날짜부터 보여요. 링크를 비워도 유튜브 검색 링크가 자동 생성되고, 미래 날짜 목록은 그날 자정(한국 시간)부터 학생에게 보여요."
        action={<LinkButton href="/admin/playlists?bulk=1">+ 플레이리스트 등록</LinkButton>}
        msg={msg}
      />
      {bulk && !editing && (
        <FormCard title="플레이리스트 등록" closeHref="/admin/playlists">
          <PlaylistBulkForm today={today} />
        </FormCard>
      )}
      {editing && (
        <FormCard title="곡 수정" closeHref="/admin/playlists">
          <PlaylistForm key={editing.id} item={editing} today={today} />
        </FormCard>
      )}

      {days.rows.length === 0 ? (
        <EmptyState title="등록된 플레이리스트가 없어요." />
      ) : (
        <div className="space-y-4">
          {days.rows.map(({ date, items }) => {
            const isToday = date === today;
            const title = items.find((i) => i.broadcast_title)?.broadcast_title;
            const host = items.find((i) => i.host)?.host;
            return (
              <section key={date} aria-label={formatKstDate(date)} className={`rounded-card bg-surface shadow-card ${isToday ? "ring-2 ring-brand/30" : ""}`}>
                <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line px-4 py-3">
                  <h2 className={`text-body font-bold ${isToday ? "text-brand" : ""}`}>
                    {formatKstDate(date)}
                    {isToday && <span className="ml-2 rounded-full bg-brand px-2 py-0.5 text-caption text-white">오늘</span>}
                  </h2>
                  {title && <span className="text-caption font-semibold">{title}</span>}
                  {host && <span className="text-caption text-muted">담당 {host}</span>}
                  <span className="ml-auto text-caption text-muted">{items.length}곡</span>
                </header>
                <ol className="divide-y divide-line">
                  {items.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
                      <span className="w-5 shrink-0 text-center text-caption text-muted">{p.display_order}</span>
                      <div className="min-w-0 flex-1">
                        <a href={playlistSongUrl(p)} target="_blank" rel="noopener noreferrer" className="font-semibold wrap-anywhere underline-offset-2 hover:underline">
                          {p.song_title} - {p.artist}
                        </a>
                        <span className="ml-2 whitespace-nowrap text-caption text-muted">{p.external_url ? "직접 링크" : "유튜브 검색"}</span>
                      </div>
                      <div className="flex shrink-0 gap-1.5">
                        <LinkButton href={`/admin/playlists?edit=${p.id}`} variant="secondary" size="sm">
                          수정
                        </LinkButton>
                        <form action={deletePlaylistItem}>
                          <input type="hidden" name="id" value={p.id} />
                          <ConfirmButton message={`'${p.song_title}'을(를) 삭제할까요?`} variant="danger">
                            삭제
                          </ConfirmButton>
                        </form>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
        </div>
      )}
      <Pagination base="/admin/playlists" page={days.page} totalPages={days.totalPages} />
    </div>
  );
}
