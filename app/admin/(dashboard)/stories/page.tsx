import type { Metadata } from "next";
import { isRegularViewer } from "@/lib/auth/session";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { LongText } from "@/components/admin/LongText";
import { Pagination } from "@/components/admin/Pagination";
import { ResponsiveTable } from "@/components/admin/ResponsiveTable";
import { parsePage } from "@/lib/admin/pagination";
import { StatusFilter } from "@/components/admin/StatusFilter";
import { SubmissionCard } from "@/components/admin/SubmissionCard";
import { SubmissionControls } from "@/components/admin/SubmissionControls";
import { STORY_CATEGORY_LABEL, STORY_STATUS_LABEL } from "@/lib/admin/submissionLabels";
import { listStories } from "@/lib/supabase/adminQueries";
import { STORY_STATUSES } from "@/lib/validation/admin";
import { deleteStory, updateStoryStatus } from "./actions";

export const metadata: Metadata = { title: "사연" };

const fmt = (iso: string) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

export default async function AdminStoriesPage({ searchParams }: PageProps<"/admin/stories">) {
  const { status, msg, page } = await searchParams;
  const regular = await isRegularViewer();
  const filter = typeof status === "string" && (STORY_STATUSES as readonly string[]).includes(status) ? status : undefined;
  const stories = await listStories(filter, parsePage(page));
  return (
    <div>
      <AdminHeader eyebrow="Stories" title="사연" description="연락처 등 개인정보가 포함되어 있어요. 방송에 소개할 때 주의해 주세요. 내용은 수정할 수 없어요." msg={msg} />
      <StatusFilter base="/admin/stories" current={filter} labels={STORY_STATUS_LABEL} />
      <ResponsiveTable
        rows={stories.rows}
        empty="접수된 사연이 없어요."
        cardTitle={(s) => `${STORY_CATEGORY_LABEL[s.category]} · ${s.is_anonymous ? "익명" : s.nickname ?? "-"}`}
        columns={[
          { header: "접수", cell: (s) => fmt(s.created_at) },
          { header: "유형", cell: (s) => STORY_CATEGORY_LABEL[s.category], hideOnCard: true },
          { header: "보낸 사람", cell: (s) => (s.is_anonymous ? "익명" : s.nickname ?? "-"), hideOnCard: true },
          { header: "내용", wrap: true, cell: (s) => <LongText text={s.content} />, className: "max-w-xs" },
          { header: "연락처", cell: (s) => (s.contact_allowed && s.contact_info ? s.contact_info : "-") },
        ]}
        actions={(s) => <SubmissionControls id={s.id} status={s.status} labels={STORY_STATUS_LABEL} updateAction={updateStoryStatus} deleteAction={regular ? deleteStory : undefined} />}
        card={(s) => (
          <SubmissionCard
            badge={STORY_CATEGORY_LABEL[s.category]}
            sender={s.is_anonymous ? "익명" : s.nickname ?? "이름 없음"}
            time={fmt(s.created_at)}
            text={s.content}
            contact={s.contact_allowed && s.contact_info ? s.contact_info : null}
            controls={<SubmissionControls id={s.id} status={s.status} labels={STORY_STATUS_LABEL} updateAction={updateStoryStatus} deleteAction={regular ? deleteStory : undefined} />}
          />
        )}
      />
      <Pagination base="/admin/stories" params={{ status: filter }} page={stories.page} totalPages={stories.totalPages} />
    </div>
  );
}
