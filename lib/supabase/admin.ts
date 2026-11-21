import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";

/**
 * service_role 클라이언트 — RLS 를 우회하므로 사용 범위를 다음으로 한정한다:
 *  1) 공개 조건을 통과한 대본 조회 / signed URL 발급 (lib/scripts/publicScripts.ts)
 *  2) super_admin 재검증 후 방송국원 Auth 계정 삭제 (app/api/admin/members/[id]/route.ts)
 *  3) super_admin 재검증 후 방송국원 비밀번호 초기화, 본인 이름·부서 수정 (app/admin/(dashboard)/members, account)
 */
export function createAdminSupabase() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !key) return null;
  return createClient(SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
