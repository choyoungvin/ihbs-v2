import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";
import { isActiveStaff, isRegularStaff, isSuperAdmin } from "./permissions";
import { isSessionExpired } from "./sessionAge";

export type Viewer = { userId: string; profile: Profile | null };

/** 서버에서 로그인 사용자 확인: getSession() 이 아니라 getUser() 로 토큰을 검증한다. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createServerSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  // 7일 지난 로그인은 서버 액션·API 에서도 로그아웃 상태로 본다 (화면은 proxy 가 로그인으로 보냄)
  if (error || !data.user || isSessionExpired(data.user.last_sign_in_at)) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("auth_user_id", data.user.id)
    .maybeSingle<Profile>();
  return { userId: data.user.id, profile: profile ?? null };
});

const PREVIEW_PROFILE: Profile = {
  id: "preview",
  auth_user_id: "preview",
  student_id: "000000",
  name: "미리보기",
  role: "super_admin",
  department: null,
  position: null,
  status: "active",
  show_profile: false,
  approved_by: null,
  approved_at: null,
  created_at: "",
  updated_at: "",
};

/**
 * 관리자 페이지용: 조건 불충족 시 적절한 화면으로 이동.
 * Supabase 미연결(개발) 상태에서는 미리보기 프로필을 돌려주며, 모든 쓰기 동작은 서버 액션에서 차단된다.
 */
export async function requireStaffPage(): Promise<Profile> {
  if (!isSupabaseConfigured()) return PREVIEW_PROFILE;
  const viewer = await getViewer();
  if (!viewer) redirect("/admin/login");
  if (viewer.profile?.status === "pending") redirect("/admin/pending");
  if (!isActiveStaff(viewer.profile)) redirect("/admin/login?error=blocked");
  return viewer.profile as Profile;
}

export async function requireSuperAdminPage(): Promise<Profile> {
  const profile = await requireStaffPage();
  if (!isSuperAdmin(profile)) redirect("/admin");
  return profile;
}

/** 서버 액션 / API 용: 리다이렉트 대신 null 반환 */
export async function getActiveStaff(): Promise<Profile | null> {
  const viewer = await getViewer();
  return isActiveStaff(viewer?.profile) ? (viewer!.profile as Profile) : null;
}

export async function getActiveSuperAdmin(): Promise<Profile | null> {
  const viewer = await getViewer();
  return isSuperAdmin(viewer?.profile) ? (viewer!.profile as Profile) : null;
}

/** 관리자 화면용: 지금 사용자가 정국원 이상인지 (수습국원이면 삭제·공지·설정 버튼을 숨김) */
export async function isRegularViewer(): Promise<boolean> {
  return isRegularStaff(await requireStaffPage());
}
