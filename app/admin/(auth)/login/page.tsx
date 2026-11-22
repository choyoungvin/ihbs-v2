import type { Metadata } from "next";
import { Eyebrow } from "@/components/common/PageHeader";
import Link from "next/link";
import { LoginForm } from "@/components/admin/LoginForm";
import { Banner } from "@/components/common/Banner";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "방송국원 로그인", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { error } = await searchParams;
  const notice =
    error === "blocked"
      ? "현재 이용할 수 없는 계정입니다. 최고관리자에게 문의해 주세요."
      : error === "expired"
        ? "보안을 위해 로그인은 7일 동안 유지돼요. 다시 로그인해 주세요."
        : undefined;
  return (
    <>
      <Eyebrow>Staff login</Eyebrow>
      <h1 className="mt-1 text-title font-bold">방송국원 로그인</h1>
      <p className="mb-6 mt-1 text-caption text-muted">학번과 비밀번호로 로그인하세요.</p>
      {!isSupabaseConfigured() && (
        <div className="mb-4 space-y-2">
          <Banner tone="warning">Supabase가 연결되지 않아 로그인할 수 없습니다.</Banner>
          <Link href="/admin" className="block text-caption font-semibold text-brand underline">
            미리보기 모드로 관리자 화면 둘러보기 (저장 불가)
          </Link>
        </div>
      )}
      <LoginForm notice={notice} />
    </>
  );
}
