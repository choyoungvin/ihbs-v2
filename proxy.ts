import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { isActiveStaff, isSuperAdmin } from "@/lib/auth/permissions";
import { isSessionExpired } from "@/lib/auth/sessionAge";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { loadSession } from "@/lib/supabase/proxy";

const GUEST_ONLY = new Set(["/admin/login", "/admin/signup"]);

export async function proxy(request: NextRequest) {
  // 미연결(개발) 상태: 관리자 화면은 미리보기 + 쓰기 차단 모드로 동작
  if (!isSupabaseConfigured()) return NextResponse.next();

  const path = request.nextUrl.pathname;
  const s = await loadSession(request);
  const status = s.profile?.status;

  // 마지막 로그인 후 7일이 지나면 이 기기만 로그아웃시키고 다시 로그인하게 한다
  if (s.user && isSessionExpired(s.user.last_sign_in_at)) {
    await s.supabase.auth.signOut({ scope: "local" });
    return GUEST_ONLY.has(path) ? s.response : s.redirect("/admin/login?error=expired");
  }

  if (GUEST_ONLY.has(path)) {
    if (s.user && isActiveStaff(s.profile)) return s.redirect("/admin");
    if (s.user && status === "pending") return s.redirect("/admin/pending");
    return s.response;
  }

  if (!s.user) return s.redirect("/admin/login");

  if (status === "pending") {
    return path === "/admin/pending" ? s.response : s.redirect("/admin/pending");
  }

  if (!isActiveStaff(s.profile)) {
    // inactive / rejected / 프로필 없음 → 세션 종료 후 안내
    await s.supabase.auth.signOut();
    return s.redirect("/admin/login?error=blocked");
  }

  if (path === "/admin/pending") return s.redirect("/admin");
  if ((path === "/admin/members" || path.startsWith("/admin/members/")) && !isSuperAdmin(s.profile)) {
    return s.redirect("/admin");
  }
  return s.response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
