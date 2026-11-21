import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { PasswordChangeForm } from "@/components/admin/PasswordChangeForm";
import { Card } from "@/components/common/Card";
import { ROLE_LABEL } from "@/lib/auth/permissions";
import { requireStaffPage } from "@/lib/auth/session";

export const metadata: Metadata = { title: "내 계정" };

export default async function AccountPage() {
  const me = await requireStaffPage();
  return (
    <div>
      <AdminHeader title="내 계정" description={`${me.name} · 학번 ${me.student_id} · ${ROLE_LABEL[me.role]}`} />
      <Card>
        <h2 className="mb-4 text-body font-bold">비밀번호 변경</h2>
        <PasswordChangeForm studentId={me.student_id} />
      </Card>
    </div>
  );
}
