import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { PasswordChangeForm } from "@/components/admin/PasswordChangeForm";
import { ProfileForm } from "@/components/admin/ProfileForm";
import { Card } from "@/components/common/Card";
import { ROLE_LABEL } from "@/lib/auth/permissions";
import { requireStaffPage } from "@/lib/auth/session";

export const metadata: Metadata = { title: "내 계정" };

export default async function AccountPage() {
  const me = await requireStaffPage();
  return (
    <div>
      <AdminHeader
        eyebrow="Account" title="내 계정"
        description={`${me.name} · 학번 ${me.student_id} · ${ROLE_LABEL[me.role]}`}
      />
      <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
        <Card>
          <h2 className="mb-1 text-body font-bold">내 정보</h2>
          <p className="mb-4 text-caption text-muted">
            학번은 바꿀 수 없어요. 학번이 틀렸다면 최고관리자가 계정을 삭제한 뒤 다시 가입 신청해야 해요.
          </p>
          <ProfileForm name={me.name} department={me.department} />
        </Card>
        <Card>
          <h2 className="mb-4 text-body font-bold">비밀번호 변경</h2>
          <PasswordChangeForm studentId={me.student_id} />
        </Card>
      </div>
    </div>
  );
}
