import type { Metadata } from "next";
import { isRegularViewer } from "@/lib/auth/session";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { FormCard } from "@/components/admin/FormCard";
import { NoticeForm } from "@/components/admin/NoticeForm";
import { Pagination } from "@/components/admin/Pagination";
import { ResponsiveTable } from "@/components/admin/ResponsiveTable";
import { parsePage } from "@/lib/admin/pagination";
import { LinkButton } from "@/components/common/Button";
import { getNotice, listNotices } from "@/lib/supabase/adminQueries";
import { deleteNotice } from "./actions";

export const metadata: Metadata = { title: "공지" };

export default async function AdminNoticesPage({
  searchParams,
}: PageProps<"/admin/notices">) {
  const { edit, new: isNew, msg, page } = await searchParams;
  const regular = await isRegularViewer();
  const [notices, editing] = await Promise.all([
    listNotices(parsePage(page)),
    typeof edit === "string" ? getNotice(edit) : null,
  ]);

  // 추가·수정 중에는 목록을 숨기고 그 화면에만 집중 (← 목록으로 버튼으로 돌아감)
  const formOpen = regular && Boolean(isNew || editing);
  return (
    <div>
      <AdminHeader
        eyebrow="Notice"
        title="공지사항"
        description={regular ? undefined : "공지 작성·수정은 정국원부터 할 수 있어요."}
        action={
          formOpen || !regular ? undefined : (
            <LinkButton href="/admin/notices?new=1">+ 공지 추가</LinkButton>
          )
        }
        msg={msg}
      />
      {formOpen && (
        <FormCard
          title={editing ? "공지 수정" : "공지 추가"}
          closeHref="/admin/notices"
        >
          <NoticeForm
            key={editing?.id ?? "new"}
            notice={editing}
          />
        </FormCard>
      )}
      {!formOpen && (
        <>
          <ResponsiveTable
            rows={notices.rows}
            empty="등록된 공지가 없어요."
            cardTitle={(n) => n.title}
            columns={[
              {
                header: "제목",
                wrap: true,
                cell: (n) => <span className="font-semibold">{n.title}</span>,
                hideOnCard: true,
              },
              { header: "분류", cell: (n) => n.category ?? "-" },
              {
                header: "홈 게시",
                cell: (n) =>
                  n.is_public ? (
                    <span className="text-success">게시 중</span>
                  ) : (
                    <span className="text-muted">공지 탭만</span>
                  ),
              },
              { header: "첨부", cell: (n) => (n.attachments?.length ? `📎 ${n.attachments.length}` : "-") },
              {
                header: "작성일",
                cell: (n) =>
                  new Date(n.created_at).toLocaleDateString("ko-KR", {
                    timeZone: "Asia/Seoul",
                  }),
              },
            ]}
            actions={regular ? (n) => (
              <>
                <LinkButton
                  href={`/admin/notices?edit=${n.id}`}
                  variant="secondary"
                  size="sm"
                >
                  수정
                </LinkButton>
                <form action={deleteNotice}>
                  <input type="hidden" name="id" value={n.id} />
                  <ConfirmButton
                    message={`'${n.title}' 공지를 삭제할까요?`}
                    variant="danger"
                  >
                    삭제
                  </ConfirmButton>
                </form>
              </>
            ) : undefined}
          />
          <Pagination
            base="/admin/notices"
            page={notices.page}
            totalPages={notices.totalPages}
          />
        </>
      )}
    </div>
  );
}
