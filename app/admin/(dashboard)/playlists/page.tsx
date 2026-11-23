import type { Metadata } from "next";
import { isRegularViewer } from "@/lib/auth/session";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { FormCard } from "@/components/admin/FormCard";
import { Pagination } from "@/components/admin/Pagination";
import { PlaylistBulkForm } from "@/components/admin/PlaylistBulkForm";
import { LinkButton } from "@/components/common/Button";
import { EmptyState } from "@/components/common/States";
import { parsePage } from "@/lib/admin/pagination";
import { isValidDate } from "@/lib/validation/admin";
import { playlistSongUrl } from "@/lib/security/safeExternalUrl";
import { getPlaylistDay, listPlaylistDays } from "@/lib/supabase/adminQueries";
import { formatKstDate, getKstDateString } from "@/lib/time/kst";
import { deletePlaylistDate } from "./actions";

export const metadata: Metadata = { title: "플레이리스트" };

export default async function AdminPlaylistsPage({
  searchParams,
}: PageProps<"/admin/playlists">) {
  const {
    editDate: rawEditDate,
    bulk,
    msg,
    page: rawPage,
  } = await searchParams;
  const regular = await isRegularViewer();
  const today = getKstDateString();
  const editDate =
    typeof rawEditDate === "string" && isValidDate(rawEditDate)
      ? rawEditDate
      : null;
  const [days, editItems] = await Promise.all([
    listPlaylistDays(parsePage(rawPage)),
    editDate ? getPlaylistDay(editDate) : null,
  ]);
  const editing =
    editDate && editItems?.length ? { date: editDate, items: editItems } : null;
  // 수정 중인 날짜는 위 수정 카드로 보여 주고 아래 목록에서는 뺀다
  const shown = days.rows.filter((d) => d.date !== editing?.date);

  // 추가·수정 중에는 목록을 숨기고 그 화면에만 집중 (← 목록으로 버튼으로 돌아감)
  const formOpen = Boolean(bulk || editing);
  return (
    <div>
      <AdminHeader
        eyebrow="Playlist"
        title="플레이리스트"
        description="날짜별로 묶어 최신 날짜부터 보여요. 링크를 비워도 유튜브 검색 링크가 자동 생성되고, 미래 날짜 목록은 그날 자정(한국 시간)부터 학생에게 보여요."
        action={
          formOpen ? undefined : (
            <LinkButton href="/admin/playlists?bulk=1">
              + 플레이리스트 등록
            </LinkButton>
          )
        }
        msg={msg}
      />
      {bulk && !editing && (
        <FormCard title="플레이리스트 등록" closeHref="/admin/playlists">
          <PlaylistBulkForm today={today} />
        </FormCard>
      )}
      {editing && (
        <FormCard
          title={`${formatKstDate(editing.date)} 플레이리스트 수정`}
          closeHref="/admin/playlists"
        >
          <PlaylistBulkForm key={editing.date} today={today} edit={editing} />
        </FormCard>
      )}

      {!formOpen && (
        <>
          {shown.length === 0 ? (
            <EmptyState title="등록된 플레이리스트가 없어요." />
          ) : (
            <div className="space-y-4">
              {shown.map(({ date, items }) => {
                const isToday = date === today;
                const title = items.find(
                  (i) => i.broadcast_title,
                )?.broadcast_title;
                return (
                  <section
                    key={date}
                    aria-label={formatKstDate(date)}
                    className={`rounded-card bg-surface shadow-card ${isToday ? "ring-2 ring-brand/30" : ""}`}
                  >
                    <header className="flex items-start gap-3 border-b border-line px-5 py-4">
                      <div className="min-w-0 flex-1">
                        <h2
                          className={`text-body font-bold ${isToday ? "text-brand" : ""}`}
                        >
                          {formatKstDate(date)}
                        </h2>
                        {(isToday || title) && (
                          <p className="mt-1 text-caption">
                            {isToday && (
                              <span className="mr-1.5 rounded-full bg-brand px-2 py-0.5 font-semibold text-white">
                                오늘
                              </span>
                            )}
                            {title && (
                              <span className="font-semibold">{title}</span>
                            )}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5 [&>form]:flex">
                        <LinkButton
                          href={`/admin/playlists?editDate=${date}`}
                          variant="secondary"
                          size="sm"
                        >
                          수정
                        </LinkButton>
                        {regular && (
                          <form action={deletePlaylistDate}>
                            <input type="hidden" name="date" value={date} />
                            <ConfirmButton
                              message={`${formatKstDate(date)} 플레이리스트(${items.length}곡)를 모두 삭제할까요?`}
                              variant="danger"
                              confirmLabel="삭제"
                            >
                              삭제
                            </ConfirmButton>
                          </form>
                        )}
                      </div>
                    </header>
                    <ol className="divide-y divide-line">
                      {items.map((p) => (
                        <li
                          key={p.id}
                          className="flex items-center gap-3 px-5 py-3.5"
                        >
                          <span className="w-6 shrink-0 font-mono text-caption font-bold text-brand">
                            {String(p.display_order).padStart(2, "0")}
                          </span>
                          <div className="min-w-0 flex-1">
                            <a
                              href={playlistSongUrl(p)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block font-semibold leading-snug wrap-anywhere underline-offset-2 hover:underline"
                            >
                              {p.song_title}
                            </a>
                            <span className="mt-0.5 block text-caption text-muted wrap-anywhere">
                              {p.artist}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </section>
                );
              })}
            </div>
          )}
          <Pagination
            base="/admin/playlists"
            page={days.page}
            totalPages={days.totalPages}
          />
        </>
      )}
    </div>
  );
}
