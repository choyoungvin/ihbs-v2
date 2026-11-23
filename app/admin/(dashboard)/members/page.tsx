import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ApproveMemberButton } from "@/components/admin/ApproveMemberButton";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { MemberDeleteButton } from "@/components/admin/MemberDeleteButton";
import { PasswordResetButton } from "@/components/admin/PasswordResetButton";
import { PromoteButton } from "@/components/admin/PromoteButton";
import { Pagination } from "@/components/admin/Pagination";
import { ResponsiveTable } from "@/components/admin/ResponsiveTable";
import { parsePage } from "@/lib/admin/pagination";
import { SectionTitle } from "@/components/common/PageHeader";
import { ROLE_LABEL } from "@/lib/auth/permissions";
import { requireSuperAdminPage } from "@/lib/auth/session";
import { listAuditLogs, listMembers, REGULAR, TRAINEE, type MemberTab } from "@/lib/supabase/adminQueries";
import type { Profile } from "@/types/database";
import { approveMember, resetMemberPassword, setMemberPosition, setMemberRole } from "./actions";

export const metadata: Metadata = { title: "방송국원 관리" };

const TABS: { key: MemberTab; label: string }[] = [
  { key: "pending", label: "승인 대기" },
  { key: "regular", label: REGULAR },
  { key: "trainee", label: TRAINEE },
];
const ACTION_LABEL: Record<string, string> = {
  "member.approve": "승인",
  "member.reject": "거절",
  "member.deactivate": "비활성화",
  "member.activate": "활성화",
  "member.status": "상태 변경",
  "member.role": "권한 변경",
  "member.position": "정국원·수습 변경",
  "member.delete": "삭제",
  "member.password_reset": "비밀번호 초기화",
  "member.profile": "이름·부서 수정",
};
const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium", timeStyle: "short" }) : "-");

function ActionButton({ action, id, name, value, label, message, variant = "secondary" }: { action: (f: FormData) => Promise<void>; id: string; name?: string; value?: string; label: string; message: string; variant?: "primary" | "secondary" | "danger" }) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      {name && <input type="hidden" name={name} value={value} />}
      <ConfirmButton message={message} variant={variant}>
        {label}
      </ConfirmButton>
    </form>
  );
}

export default async function MembersPage({ searchParams }: PageProps<"/admin/members">) {
  const me = await requireSuperAdminPage();
  const { tab: rawTab, msg, page, logPage } = await searchParams;
  const tab: MemberTab = TABS.find((t) => t.key === rawTab)?.key ?? "pending";
  const tabLabel = TABS.find((t) => t.key === tab)!.label;
  const [members, logs] = await Promise.all([listMembers(tab, parsePage(page)), listAuditLogs(parsePage(logPage))]);

  const actions = (m: Profile) => {
    const self = m.id === me.id;
    const who = `${m.name}(${m.student_id})`;
    if (m.status === "pending")
      return (
        <>
          <ApproveMemberButton id={m.id} who={who} action={approveMember} />
          <MemberDeleteButton id={m.id} studentId={m.student_id} name={m.name} tab={tab} reject />
        </>
      );
    if (self) return <span className="col-span-2 text-caption text-muted">본인 계정</span>;
    const trainee = m.position === TRAINEE;
    return (
      <>
        <ActionButton
          action={setMemberPosition}
          id={m.id}
          name="position"
          value={trainee ? REGULAR : TRAINEE}
          label={trainee ? "정국원으로" : "수습국원으로"}
          variant={trainee ? "primary" : "secondary"}
          message={`${who}님을 ${trainee ? REGULAR : TRAINEE}으로 바꿀까요?`}
        />
        {m.role === "staff" ? (
          <PromoteButton id={m.id} studentId={m.student_id} name={m.name} action={setMemberRole} />
        ) : (
          <form action={setMemberRole}>
            <input type="hidden" name="id" value={m.id} />
            <input type="hidden" name="role" value="staff" />
            <ConfirmButton message={`${who}님의 최고관리자 권한을 해제하고 방송국원으로 변경할까요?`}>방송국원으로 변경</ConfirmButton>
          </form>
        )}
        <PasswordResetButton id={m.id} name={m.name} action={resetMemberPassword} />
        <MemberDeleteButton id={m.id} studentId={m.student_id} name={m.name} tab={tab} />
      </>
    );
  };

  return (
    <div>
      <AdminHeader eyebrow="Members" title="방송국원 관리" description="승인할 때 정국원·수습국원을 고를 수 있어요. 승인·거절·정국원 전환·권한 변경·삭제는 최고관리자만 할 수 있고, 모두 감사 로그에 기록돼요." msg={msg} />
      <nav aria-label="계정 상태" className="mb-4">
        <ul className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <li key={t.key} className="shrink-0">
              <Link
                href={`/admin/members?tab=${t.key}`}
                aria-current={t.key === tab ? "page" : undefined}
                className={`touch-target inline-flex min-h-10 items-center rounded-full px-4 text-caption font-semibold ${t.key === tab ? "bg-text text-white" : "bg-surface text-muted"}`}
              >
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <ResponsiveTable
        rows={members.rows}
        empty={`${tabLabel} 계정이 없어요.`}
        cardTitle={(m) => `${m.name} (${m.student_id})`}
        columns={[
          { header: "학번", cell: (m) => m.student_id, hideOnCard: true },
          { header: "이름", cell: (m) => <span className="font-semibold">{m.name}</span>, hideOnCard: true },
          { header: "부서", wrap: true, cell: (m) => m.department ?? "-" },
          { header: "권한", cell: (m) => ROLE_LABEL[m.role] },
          { header: "신청일", cell: (m) => fmt(m.created_at) },
          { header: "승인일", cell: (m) => fmt(m.approved_at) },
        ]}
        actions={actions}
      />
      <Pagination base="/admin/members" params={{ tab }} page={members.page} totalPages={members.totalPages} />

      <SectionTitle eyebrow="Log">최근 감사 로그</SectionTitle>
      {logs.rows.length ? (
        <ul className="divide-y divide-line rounded-card bg-surface text-caption shadow-card">
          {logs.rows.map((l) => (
            <li key={l.id} className="flex flex-wrap gap-x-3 gap-y-1 px-4 py-3">
              <span className="text-muted">{fmt(l.created_at)}</span>
              <span className="font-semibold">{ACTION_LABEL[l.action] ?? l.action}</span>
              <span>대상 {String((l.detail as { student_id?: string } | null)?.student_id ?? "-")}</span>
              <span className="text-muted">처리 {l.actor ? `${l.actor.name}(${l.actor.student_id})` : "시스템"}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-caption text-muted">기록이 없어요.</p>
      )}
      <Pagination base="/admin/members" params={{ tab, page: typeof page === "string" ? page : undefined }} param="logPage" page={logs.page} totalPages={logs.totalPages} />
    </div>
  );
}
