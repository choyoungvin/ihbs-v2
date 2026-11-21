import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { FormCard } from "@/components/admin/FormCard";
import { PlaylistBulkForm } from "@/components/admin/PlaylistBulkForm";
import { PlaylistForm } from "@/components/admin/PlaylistForm";
import { ResponsiveTable } from "@/components/admin/ResponsiveTable";
import { LinkButton } from "@/components/common/Button";
import { playlistSongUrl } from "@/lib/security/safeExternalUrl";
import { getPlaylistItem, listPlaylists } from "@/lib/supabase/adminQueries";
import { formatKstDate, getKstDateString } from "@/lib/time/kst";
import { deletePlaylistItem } from "./actions";

export const metadata: Metadata = { title: "플레이리스트" };

export default async function AdminPlaylistsPage({ searchParams }: PageProps<"/admin/playlists">) {
  const { edit, new: isNew, bulk, msg } = await searchParams;
  const today = getKstDateString();
  const [items, editing] = await Promise.all([listPlaylists(), typeof edit === "string" ? getPlaylistItem(edit) : null]);

  return (
    <div>
      <AdminHeader
        title="플레이리스트"
        description="링크를 비워도 유튜브 검색 링크가 자동 생성돼요. 미래 날짜 목록은 그날 자정(한국 시간)부터 학생에게 보여요."
        action={
          <div className="flex gap-2">
            <LinkButton href="/admin/playlists?bulk=1">+ 하루 목록 추가</LinkButton>
            <LinkButton href="/admin/playlists?new=1" variant="secondary">
              + 한 곡 추가
            </LinkButton>
          </div>
        }
        msg={msg}
      />
      {bulk && !editing && (
        <FormCard title="하루 목록 한 번에 추가" closeHref="/admin/playlists">
          <PlaylistBulkForm today={today} />
        </FormCard>
      )}
      {(isNew || editing) && (
        <FormCard title={editing ? "곡 수정" : "곡 추가"} closeHref="/admin/playlists">
          <PlaylistForm key={editing?.id ?? "new"} item={editing} today={today} />
        </FormCard>
      )}
      <ResponsiveTable
        rows={items}
        empty="등록된 곡이 없어요."
        cardTitle={(p) => `${p.song_title} - ${p.artist}`}
        columns={[
          { header: "날짜", cell: (p) => <span className={p.broadcast_date === today ? "font-bold text-brand" : ""}>{formatKstDate(p.broadcast_date)}{p.broadcast_date === today && " (오늘)"}</span> },
          { header: "순서", cell: (p) => p.display_order },
          {
            header: "곡",
            hideOnCard: true,
            cell: (p) => (
              <a href={playlistSongUrl(p)} target="_blank" rel="noopener noreferrer" className="font-semibold underline-offset-2 hover:underline">
                {p.song_title} - {p.artist}
              </a>
            ),
          },
          { header: "방송", cell: (p) => p.broadcast_title ?? "-" },
          { header: "담당", cell: (p) => p.host ?? "-" },
          { header: "링크", cell: (p) => (p.external_url ? "직접 링크" : "유튜브 검색") },
        ]}
        actions={(p) => (
          <>
            <LinkButton href={`/admin/playlists?edit=${p.id}`} variant="secondary" className="min-h-10 px-3 text-caption">
              수정
            </LinkButton>
            <form action={deletePlaylistItem}>
              <input type="hidden" name="id" value={p.id} />
              <ConfirmButton message={`'${p.song_title}'을(를) 삭제할까요?`} variant="danger">
                삭제
              </ConfirmButton>
            </form>
          </>
        )}
      />
    </div>
  );
}
