import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { LongText } from "@/components/admin/LongText";
import { Pagination } from "@/components/admin/Pagination";
import { ResponsiveTable } from "@/components/admin/ResponsiveTable";
import { parsePage } from "@/lib/admin/pagination";
import { StatusFilter } from "@/components/admin/StatusFilter";
import { SubmissionControls } from "@/components/admin/SubmissionControls";
import { STORY_CATEGORY_LABEL, STORY_STATUS_LABEL } from "@/lib/admin/submissionLabels";
import { listStories } from "@/lib/supabase/adminQueries";
import { STORY_STATUSES } from "@/lib/validation/admin";
import { deleteStory, updateStoryStatus } from "./actions";

export const metadata: Metadata = { title: "사연" };

const fmt = (iso: string) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

export default async function AdminStoriesPage({ searchParams }: PageProps<"/admin/stories">) {
  const { status, msg, page } = await searchParams;
  const filter = typeof status === "string" && (STORY_STATUSES as readonly string[]).includes(status) ? status : undefined;
  const stories = await listStories(filter, parsePage(page));
  return (
    <div>
      <AdminHeader title="사연" description="연락처 등 개인정보가 포함되어 있어요. 방송에 소개할 때 주의해 주세요. 내용은 수정할 수 없어요." msg={msg} />
      <StatusFilter base="/admin/stories" current={filter} labels={STORY_STATUS_LABEL} />
      <ResponsiveTable
        rows={stories.rows}
        empty="접수된 사연이 없어요."
        cardTitle={(s) => `${STORY_CATEGORY_LABEL[s.category]} · ${s.is_anonymous ? "익명" : s.nickname ?? "-"}`}
        columns={[
          { header: "접수", cell: (s) => fmt(s.created_at) },
          { header: "유형", cell: (s) => STORY_CATEGORY_LABEL[s.category], hideOnCard: true },
          { header: "보낸 사람", wrap: true, cell: (s) => (s.is_anonymous ? "익명" : s.nickname ?? "-"), hideOnCard: true },
          { header: "내용", wrap: true, cell: (s) => <LongText text={s.content} />, className: "max-w-md" },
          { header: "연락처", wrap: true, cell: (s) => (s.contact_allowed && s.contact_info ? s.contact_info : "-") },
          { header: "상태", cell: (s) => <span className="font-semibold">{STORY_STATUS_LABEL[s.status]}</span> },
        ]}
        actions={(s) => <SubmissionControls id={s.id} status={s.status} labels={STORY_STATUS_LABEL} updateAction={updateStoryStatus} deleteAction={deleteStory} />}
      />
      <Pagination base="/admin/stories" params={{ status: filter }} page={stories.page} totalPages={stories.totalPages} />
    </div>
  );
}
