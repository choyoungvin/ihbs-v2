import type { Metadata } from "next";
import { isRegularViewer } from "@/lib/auth/session";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { FormCard } from "@/components/admin/FormCard";
import { Pagination } from "@/components/admin/Pagination";
import { ResponsiveTable } from "@/components/admin/ResponsiveTable";
import { parsePage } from "@/lib/admin/pagination";
import { ScriptForm } from "@/components/admin/ScriptForm";
import { LinkButton } from "@/components/common/Button";
import {
  isScriptVisible,
  occurrenceOn,
  statusAt,
} from "@/lib/broadcast/resolveStatus";
import {
  getScript,
  listBroadcasts,
  listScripts,
} from "@/lib/supabase/adminQueries";
import {
  formatKstDate,
  formatTime,
  getKstNow,
  weekdayLabel,
} from "@/lib/time/kst";
import type { Broadcast, Script } from "@/types/database";
import { deleteScript } from "./actions";

export const metadata: Metadata = { title: "대본" };

function visibility(
  s: Script,
  b: Broadcast | undefined,
  now: Date,
): { text: string; tone: string } {
  if (!s.broadcast_id || !b)
    return { text: "비공개 (방송 미연결)", tone: "text-muted" };
  if (!s.is_public) return { text: "비공개 (승인 전)", tone: "text-warning" };
  if (isScriptVisible(s, b, now))
    return { text: "학생 공개 중", tone: "text-success" };
  const occ = s.broadcast_date ? occurrenceOn(b, s.broadcast_date) : null;
  if (!occ) return { text: "비공개 (방송 날짜 불일치)", tone: "text-danger" };
  if (statusAt(occ, getKstNow(now).epochMs) === "cancelled")
    return { text: "비공개 (휴방)", tone: "text-warning" };
  return { text: "방송 종료 후 자동 공개", tone: "text-brand" };
}

export default async function AdminScriptsPage({
  searchParams,
}: PageProps<"/admin/scripts">) {
  const { edit, new: isNew, msg, page } = await searchParams;
  const regular = await isRegularViewer();
  const [scripts, broadcasts, editing] = await Promise.all([
    listScripts(parsePage(page)),
    listBroadcasts(),
    typeof edit === "string" ? getScript(edit) : null,
  ]);
  const byId = new Map(broadcasts.map((b) => [b.id, b]));
  const now = new Date();
  const options = broadcasts.map((b) => ({
    id: b.id,
    label: `${b.corner_name || b.title} (${b.schedule_type === "weekly" ? `매주 ${weekdayLabel(b.day_of_week ?? 0)}` : b.broadcast_date} ${formatTime(b.broadcast_time)})`,
  }));

  // 추가·수정 중에는 목록을 숨기고 그 화면에만 집중 (← 목록으로 버튼으로 돌아감)
  const formOpen = Boolean(isNew || editing);
  return (
    <div>
      <AdminHeader
        eyebrow="Scripts"
        title="대본"
        description="방송 종료 후 자동 공개됩니다. 개인정보와 가사를 확인한 뒤 공개 승인을 체크하세요."
        action={
          formOpen ? undefined : (
            <LinkButton href="/admin/scripts?new=1">+ 대본 추가</LinkButton>
          )
        }
        msg={msg}
      />
      {(isNew || editing) && (
        <FormCard
          title={editing ? "대본 수정" : "대본 추가"}
          closeHref="/admin/scripts"
        >
          <ScriptForm
            key={editing?.id ?? "new"}
            script={editing}
            broadcasts={options}
            canPublish={regular}
          />
        </FormCard>
      )}
      {!formOpen && (
        <>
          <ResponsiveTable
            rows={scripts.rows}
            empty="등록된 대본이 없어요."
            cardTitle={(s) => s.title}
            columns={[
              {
                header: "제목",
                wrap: true,
                cell: (s) => <span className="font-semibold">{s.title}</span>,
                hideOnCard: true,
              },
              {
                header: "방송",
                wrap: true,
                cell: (s) =>
                  s.broadcast_id
                    ? (byId.get(s.broadcast_id)?.title ?? "-")
                    : "-",
              },
              {
                header: "날짜",
                cell: (s) =>
                  s.broadcast_date ? formatKstDate(s.broadcast_date) : "-",
              },
              {
                header: "파일",
                wrap: true,
                cell: (s) =>
                  s.file_path ? (
                    <a
                      href={`/api/admin/scripts/${s.id}/file`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand underline"
                    >
                      {s.file_name ?? s.file_type}
                    </a>
                  ) : (
                    "-"
                  ),
              },
              {
                header: "학생 공개",
                cell: (s) => {
                  const v = visibility(
                    s,
                    s.broadcast_id ? byId.get(s.broadcast_id) : undefined,
                    now,
                  );
                  return (
                    <span className={`font-semibold ${v.tone}`}>{v.text}</span>
                  );
                },
              },
            ]}
            actions={(s) => (
              <>
                <LinkButton
                  href={`/admin/scripts?edit=${s.id}`}
                  variant="secondary"
                  size="sm"
                >
                  수정
                </LinkButton>
                {regular && (
                  <form action={deleteScript}>
                    <input type="hidden" name="id" value={s.id} />
                    <ConfirmButton
                      message={`'${s.title}' 대본과 첨부 파일을 삭제할까요? 되돌릴 수 없어요.`}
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
            base="/admin/scripts"
            page={scripts.page}
            totalPages={scripts.totalPages}
          />
        </>
      )}
    </div>
  );
}
