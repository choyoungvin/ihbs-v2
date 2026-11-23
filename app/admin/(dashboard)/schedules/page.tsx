import type { Metadata } from "next";
import { isRegularViewer } from "@/lib/auth/session";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { FormCard } from "@/components/admin/FormCard";
import { Pagination } from "@/components/admin/Pagination";
import { ResponsiveTable } from "@/components/admin/ResponsiveTable";
import { pageOf, parsePage } from "@/lib/admin/pagination";
import { ScheduleForm } from "@/components/admin/ScheduleForm";
import { LinkButton } from "@/components/common/Button";
import { StatusBadge } from "@/components/common/StatusBadge";
import { getTodayBroadcasts } from "@/lib/broadcast/resolveStatus";
import { getBroadcast, listBroadcasts } from "@/lib/supabase/adminQueries";
import { formatKstDate, weekdayLabel } from "@/lib/time/kst";
import { deleteBroadcast } from "./actions";

export const metadata: Metadata = { title: "방송 스케줄" };

export default async function SchedulesPage({
  searchParams,
}: PageProps<"/admin/schedules">) {
  const { edit, new: isNew, msg, page } = await searchParams;
  const regular = await isRegularViewer();
  const [all, editing] = await Promise.all([
    listBroadcasts(),
    typeof edit === "string" ? getBroadcast(edit) : null,
  ]);
  const broadcasts = pageOf(all, parsePage(page));
  const todayStatus = new Map(
    getTodayBroadcasts(all, new Date()).map((o) => [o.broadcast.id, o.status]),
  );

  // 추가·수정 중에는 목록을 숨기고 그 화면에만 집중 (← 목록으로 버튼으로 돌아감)
  const formOpen = Boolean(isNew || editing);
  return (
    <div>
      <AdminHeader
        eyebrow="Schedule"
        title="방송 스케줄"
        description="상태는 직접 바꾸지 않아요. 시간에 따라 자동으로 예정 → 방송 중 → 종료로 바뀝니다."
        action={
          formOpen ? undefined : (
            <LinkButton href="/admin/schedules?new=1">+ 방송 추가</LinkButton>
          )
        }
        msg={msg}
      />
      {(isNew || editing) && (
        <FormCard
          title={editing ? "방송 수정" : "방송 추가"}
          closeHref="/admin/schedules"
        >
          <ScheduleForm key={editing?.id ?? "new"} broadcast={editing} />
        </FormCard>
      )}
      {!formOpen && (
        <>
          <ResponsiveTable
            rows={broadcasts.rows}
            empty="등록된 방송이 없어요. 오른쪽 위 '방송 추가'로 시작하세요."
            cardTitle={(b) => b.corner_name || b.title}
            columns={[
              {
                header: "코너명",
                wrap: true,
                cell: (b) => (
                  <span className="font-semibold">
                    {b.corner_name || b.title}
                  </span>
                ),
                hideOnCard: true,
              },
              {
                header: "편성",
                cell: (b) =>
                  b.schedule_type === "weekly"
                    ? `매주 ${weekdayLabel(b.day_of_week ?? 0)}요일`
                    : formatKstDate(b.broadcast_date!),
              },
              { header: "아나운서", cell: (b) => b.host || "-" },
              {
                header: "휴방",
                cell: (b) =>
                  b.is_cancelled
                    ? "전체 휴방"
                    : b.cancelled_dates?.length
                      ? b.cancelled_dates.join(", ")
                      : "-",
              },
              {
                header: "오늘 상태",
                cell: (b) =>
                  todayStatus.has(b.id) ? (
                    <StatusBadge status={todayStatus.get(b.id)!} />
                  ) : (
                    <span className="text-muted">오늘 없음</span>
                  ),
              },
            ]}
            actions={(b) => (
              <>
                <LinkButton
                  href={`/admin/schedules?edit=${b.id}`}
                  variant="secondary"
                  size="sm"
                >
                  수정
                </LinkButton>
                {regular && (
                  <form action={deleteBroadcast}>
                    <input type="hidden" name="id" value={b.id} />
                    <ConfirmButton
                      message={`'${b.corner_name || b.title}' 방송을 삭제할까요? 연결된 대본은 방송 연결이 해제되어 학생에게 공개되지 않아요.`}
                      variant="danger"
                    >
                      삭제
                    </ConfirmButton>
                  </form>
                )}
              </>
            )}
          />
          <Pagination
            base="/admin/schedules"
            page={broadcasts.page}
            totalPages={broadcasts.totalPages}
          />
        </>
      )}
    </div>
  );
}
