import type { Metadata } from "next";
import { Eyebrow } from "@/components/common/PageHeader";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { leavePendingAction } from "@/lib/auth/actions";
import { Card } from "@/components/common/Card";

export const metadata: Metadata = { title: "승인 대기 중", robots: { index: false } };

export default async function PendingPage({ searchParams }: PageProps<"/admin/pending">) {
  const { new: isNew } = await searchParams;
  return (
    <Card className="space-y-4 text-center">
      <Eyebrow>Pending</Eyebrow>
      <h1 className="!mt-1 text-title font-bold">{isNew ? "가입 신청이 완료되었어요" : "승인 대기 중이에요"}</h1>
      <p className="text-body text-muted">
        최고관리자 승인 후 이용할 수 있습니다.
        <br />
        승인이 완료되면 다시 로그인해 주세요.
      </p>
      <form action={leavePendingAction}>
        <SubmitButton variant="secondary" className="w-full" pendingText="이동 중…">
          확인
        </SubmitButton>
      </form>
    </Card>
  );
}
