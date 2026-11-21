import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { LongText } from "@/components/admin/LongText";
import { Pagination } from "@/components/admin/Pagination";
import { ResponsiveTable } from "@/components/admin/ResponsiveTable";
import { parsePage } from "@/lib/admin/pagination";
import { StatusFilter } from "@/components/admin/StatusFilter";
import { SubmissionControls } from "@/components/admin/SubmissionControls";
import { SONG_STATUS_LABEL } from "@/lib/admin/submissionLabels";
import { youtubeSearchUrl } from "@/lib/security/safeExternalUrl";
import { listSongRequests } from "@/lib/supabase/adminQueries";
import { SONG_STATUSES } from "@/lib/validation/admin";
import { deleteSong, updateSongStatus } from "./actions";

export const metadata: Metadata = { title: "신청곡" };

const fmt = (iso: string) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

export default async function AdminSongRequestsPage({ searchParams }: PageProps<"/admin/song-requests">) {
  const { status, msg, page } = await searchParams;
  const filter = typeof status === "string" && (SONG_STATUSES as readonly string[]).includes(status) ? status : undefined;
  const songs = await listSongRequests(filter, parsePage(page));
  return (
    <div>
      <AdminHeader title="신청곡" description="곡 제목을 누르면 유튜브 검색으로 확인할 수 있어요. 내용은 수정할 수 없어요." msg={msg} />
      <StatusFilter base="/admin/song-requests" current={filter} labels={SONG_STATUS_LABEL} />
      <ResponsiveTable
        rows={songs.rows}
        empty="접수된 신청곡이 없어요."
        cardTitle={(s) => `${s.song_title} - ${s.artist}`}
        columns={[
          { header: "접수", cell: (s) => fmt(s.created_at) },
          {
            header: "곡", wrap: true,
            hideOnCard: true,
            cell: (s) => (
              <a href={youtubeSearchUrl(s.artist, s.song_title)} target="_blank" rel="noopener noreferrer" className="font-semibold hover:underline">
                {s.song_title} - {s.artist}
              </a>
            ),
          },
          { header: "보낸 사람", wrap: true, cell: (s) => (s.is_anonymous ? "익명" : s.nickname ?? "-") },
          { header: "메시지", wrap: true, cell: (s) => <LongText text={s.message} />, className: "max-w-sm" },
          { header: "연락처", wrap: true, cell: (s) => (s.contact_allowed && s.contact_info ? s.contact_info : "-") },
          { header: "상태", cell: (s) => <span className="font-semibold">{SONG_STATUS_LABEL[s.status]}</span> },
        ]}
        actions={(s) => <SubmissionControls id={s.id} status={s.status} labels={SONG_STATUS_LABEL} updateAction={updateSongStatus} deleteAction={deleteSong} />}
      />
      <Pagination base="/admin/song-requests" params={{ status: filter }} page={songs.page} totalPages={songs.totalPages} />
    </div>
  );
}
