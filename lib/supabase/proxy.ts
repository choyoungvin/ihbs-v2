import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Profile } from "@/types/database";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./env";

/**
 * proxy.ts 에서 호출: 세션 쿠키를 갱신하고 로그인 사용자와 프로필을 확인한다.
 * 진짜 방어선은 RLS 이며, 여기서는 화면 접근만 1차로 걸러낸다.
 */
export async function loadSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  let profile: Pick<Profile, "role" | "status"> | null = null;
  if (data.user) {
    const { data: row } = await supabase
      .from("profiles")
      .select("role, status")
      .eq("auth_user_id", data.user.id)
      .maybeSingle();
    profile = row as Pick<Profile, "role" | "status"> | null;
  }
  return {
    supabase,
    user: data.user,
    profile,
    /** 갱신된 세션 쿠키를 유지한 채 리다이렉트 */
    redirect(to: string) {
      const res = NextResponse.redirect(new URL(to, request.url));
      response.cookies.getAll().forEach((c) => res.cookies.set(c));
      res.headers.set("Cache-Control", "no-store");
      return res;
    },
    get response() {
      return response;
    },
  };
}
