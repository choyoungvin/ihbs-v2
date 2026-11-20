import type { Metadata } from "next";
import { SignupForm } from "@/components/admin/SignupForm";

export const metadata: Metadata = { title: "방송국원 가입 신청", robots: { index: false } };

export default function SignupPage() {
  return (
    <>
      <h1 className="text-title font-bold">방송국원 가입 신청</h1>
      <p className="mb-6 mt-1 text-caption text-muted">신청 후 최고관리자가 승인하면 이용할 수 있어요.</p>
      <SignupForm />
    </>
  );
}
