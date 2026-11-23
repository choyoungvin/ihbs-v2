import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { MemberDeleteButton } from "@/components/admin/MemberDeleteButton";
import { PasswordResetButton } from "@/components/admin/PasswordResetButton";
import { PromoteButton } from "@/components/admin/PromoteButton";
import { Pagination } from "@/components/admin/Pagination";
import { ResponsiveTable } from "@/components/admin/ResponsiveTable";
import { parsePage } from "@/lib/admin/pagination";
import { SectionTitle } from "@/components/common/PageHeader";
import { ROLE_LABEL, STATUS_LABEL } from "@/lib/auth/permissions";
import { requireSuperAdminPage } from "@/lib/auth/session";
import { listAuditLogs, listMembers } from "@/lib/supabase/adminQueries";
import type { AccountStatus, Profile } from "@/types/database";
import { resetMemberPassword, setMemberRole, setMemberStatus } from "./actions";

export const metadata: Metadata = { title: "방송국원 관리" };

const TABS: AccountStatus[] = ["pending", "active", "inactive", "rejected"];
const ACTION_LABEL: Record<string, string> = {
  "member.approve": "승인",
  "member.reject": "거절",
  "member.deactivate": "비활성화",
  "member.activate": "활성화",
  "member.status": "상태 변경",
  "member.role": "권한 변경",
  "member.delete": "삭제",
  "member.password_reset": "비밀번호 초기화",
  "member.profile": "이름·부서 수정",
};
const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium", timeStyle: "short" }) : "-");

function StatusButton({ id, status, label, message, variant = "secondary" }: { id: string; status: AccountStatus; label: string; message: string; variant?: "primary" | "secondary" | "danger" }) {
  return (
    <form action={setMemberStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <ConfirmButton message={message} variant={variant}>
        {label}
      </ConfirmButton>
    </form>
  );
}

export default async function MembersPage({ searchParams }: PageProps<"/admin/members">) {
  const me = await requireSuperAdminPage();
  const { tab: rawTab, msg, page, logPage } = await searchParams;
  const tab: AccountStatus = TABS.includes(rawTab as AccountStatus) ? (rawTab as AccountStatus) : "pending";
  const [members, logs] = await Promise.all([listMembers(tab, parsePage(page)), listAuditLogs(parsePage(logPage))]);

  const actions = (m: Profile) => {
    const self = m.id === me.id;
    const who = `${m.name}(${m.student_id})`;
    if (m.status === "pending")
      return (
        <>
          <StatusButton id={m.id} status="active" label="승인" variant="primary" message={`${who}님의 가입을 승인할까요? 방송국원(staff) 권한으로 시작합니다.`} />
          <StatusButton id={m.id} status="rejected" label="거절" variant="danger" message={`${who}님의 가입 신청을 거절할까요?`} />
        </>
      );
    if (self) return <span className="col-span-2 text-caption text-muted">본인 계정</span>;
    return (
      <>
        {m.status === "active" ? (
          <>
            {m.role === "staff" ? (
              <PromoteButton id={m.id} studentId={m.student_id} name={m.name} action={setMemberRole} />
            ) : (
              <form action={setMemberRole}>
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="role" value="staff" />
                <ConfirmButton message={`${who}님의 최고관리자 권한을 해제하고 방송국원으로 변경할까요?`}>방송국원으로 변경</ConfirmButton>
              </form>
            )}
            <StatusButton id={m.id} status="inactive" label="비활성화" variant="danger" message={`${who}님 계정을 비활성화할까요? 관리자 기능을 쓸 수 없게 됩니다.`} />
          </>
        ) : (
          <StatusButton id={m.id} status="active" label={m.status === "rejected" ? "승인" : "다시 활성화"} message={`${who}님 계정을 활성화할까요?`} />
        )}
        {m.status !== "rejected" && <PasswordResetButton id={m.id} name={m.name} action={resetMemberPassword} />}
        <MemberDeleteButton id={m.id} studentId={m.student_id} name={m.name} tab={tab} />
      </>
    );
  };

  return (
    <div>
      <AdminHeader eyebrow="Members" title="방송국원 관리" description="승인·거절·비활성화·권한 변경·삭제는 최고관리자만 할 수 있고, 모두 감사 로그에 기록돼요." msg={msg} />
      <nav aria-label="계정 상태" className="mb-4">
        <ul className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <li key={t} className="shrink-0">
              <Link
                href={`/admin/members?tab=${t}`}
                aria-current={t === tab ? "page" : undefined}
                className={`touch-target inline-flex min-h-10 items-center rounded-full px-4 text-caption font-semibold ${t === tab ? "bg-text text-white" : "bg-surface text-muted"}`}
              >
                {STATUS_LABEL[t]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <ResponsiveTable
        rows={members.rows}
        empty={`${STATUS_LABEL[tab]} 계정이 없어요.`}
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
