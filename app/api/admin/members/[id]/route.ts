import { NextResponse, type NextRequest } from "next/server";
import { getActiveSuperAdmin } from "@/lib/auth/session";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fail(status: number, error: string) {
  return NextResponse.json({ ok: false, error }, { status });
}

/**
 * 방송국원 계정 삭제 (서버 전용).
 * 호출자가 active super_admin 인지 서버에서 다시 검증한 뒤에만 service_role 로 Auth 사용자를 삭제한다.
 * (profiles 는 on delete cascade, 마지막 super_admin 보호는 DB 트리거가 다시 막는다)
 */
export async function DELETE(request: NextRequest, ctx: RouteContext<"/api/admin/members/[id]">) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) return fail(403, "허용되지 않은 요청입니다.");

  const caller = await getActiveSuperAdmin();
  if (!caller) return fail(403, "권한이 없습니다.");

  const { id } = await ctx.params;
  if (!UUID.test(id)) return fail(400, "잘못된 요청입니다.");
  if (id === caller.id) return fail(400, "자기 자신의 계정은 삭제할 수 없어요.");

  const supabase = await createServerSupabase();
  const { data: target } = await supabase!.from("profiles").select("*").eq("id", id).maybeSingle<Profile>();
  if (!target) return fail(404, "계정을 찾을 수 없어요.");

  const admin = createAdminSupabase();
  if (!admin) return fail(503, "서버 설정(SUPABASE_SERVICE_ROLE_KEY)이 없어 삭제할 수 없어요.");

  if (target.role === "super_admin" && target.status === "active") {
    const { count } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "super_admin").eq("status", "active");
    if ((count ?? 0) <= 1) return fail(400, "마지막 남은 최고관리자는 삭제할 수 없어요.");
  }

  const { error } = await admin.auth.admin.deleteUser(target.auth_user_id);
  if (error) {
    console.error("[members] delete failed", error.status);
    return fail(500, "삭제하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }

  await admin.from("admin_audit_logs").insert({
    actor_id: caller.id,
    // 승인 대기 중 '거절'은 신청을 지우는 것 → 감사 로그에는 거절로 남긴다
    action: target.status === "pending" ? "member.reject" : "member.delete",
    target_id: target.id,
    detail: { student_id: target.student_id, name: target.name, role: target.role, status: target.status },
  });
  return NextResponse.json({ ok: true });
}
