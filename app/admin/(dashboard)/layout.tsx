import type { Metadata } from "next";
import { Logo } from "@/components/common/Logo";
import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { LogoutButton } from "@/components/admin/LogoutButton";
import { Banner } from "@/components/common/Banner";
import { ROLE_LABEL, TRAINEE, isRegularStaff, isSuperAdmin } from "@/lib/auth/permissions";
import { requireStaffPage } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: { default: "관리자", template: "%s | IHBS 관리자" }, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const profile = await requireStaffPage();
  const roleLabel = profile.role === "staff" && profile.position === TRAINEE ? TRAINEE : ROLE_LABEL[profile.role];
  return (
    <div className="min-h-dvh w-full px-5 pb-[calc(var(--safe-bottom)+32px)] pt-[calc(var(--safe-top)+16px)] lg:flex lg:gap-8 lg:px-8">
      <aside className="lg:sticky lg:top-6 lg:h-fit lg:w-48 lg:shrink-0">
        <div className="flex items-center justify-between lg:block">
          <Link href="/admin" className="inline-flex items-center gap-2 text-body font-bold">
            <Logo height={32} priority />
            관리자
          </Link>
          <p className="hidden text-caption text-muted lg:mt-3 lg:block">
            {profile.name} · {roleLabel}
          </p>
          <AdminNav
            isSuperAdmin={isSuperAdmin(profile)}
            isRegular={isRegularStaff(profile)}
            account={
              <div className="space-y-3">
                <p className="text-center text-caption text-muted">
                  {profile.name} · {roleLabel}
                </p>
                <LogoutButton />
              </div>
            }
          />
        </div>
        <div className="mt-4 hidden lg:block">
          <LogoutButton />
        </div>
      </aside>
      <main className="mt-6 min-w-0 flex-1 lg:mt-0">
        {!isSupabaseConfigured() && (
          <div className="mb-4">
            <Banner tone="warning">
              Supabase가 연결되지 않아 미리보기 모드입니다. 예시 데이터만 보이며 저장·수정·삭제는 동작하지 않습니다.
            </Banner>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
