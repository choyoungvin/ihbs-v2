"use server";

import { adminContext, flash, PREVIEW_ERROR } from "@/lib/admin/crud";
import { generateTempPassword } from "@/lib/auth/tempPassword";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { REGULAR, TRAINEE } from "@/lib/auth/permissions";
import { uuid } from "@/lib/validation/admin";
import type { Profile } from "@/types/database";

const PATH = "/admin/members";

function errorCode(message = ""): string {
  if (message.includes("last_super_admin")) return "last_admin";
  if (message.includes("cannot_demote_self") || message.includes("cannot_delete_self")) return "self";
  return "error";
}

async function superCtx(f: FormData) {
  const ctx = await adminContext("super");
  if (!ctx.ok) flash(PATH, ctx.error === PREVIEW_ERROR ? "preview" : "forbidden");
  const id = uuid.safeParse(f.get("id"));
  if (!id.success) flash(PATH, "error");
  const { data: target } = await ctx.supabase.from("profiles").select("*").eq("id", id.data).maybeSingle<Profile>();
  if (!target) flash(PATH, "error");
  return { ...ctx, target };
}

/** 가입 승인 (super_admin 만): 승인 창에서 고른 정국원/수습국원으로 시작. 트리거가 감사 로그와 보호 규칙을 다시 강제 */
export async function approveMember(f: FormData) {
  const position = f.get("position");
  if (position !== TRAINEE && position !== REGULAR) flash(PATH, "error");
  const { supabase, target } = await superCtx(f);
  if (target.status !== "pending") flash(PATH, "error");
  const { error } = await supabase.from("profiles").update({ status: "active", position }).eq("id", target.id);
  if (error) console.error("[admin] member approve failed", error.code);
  flash(PATH, error ? errorCode(error.message) : "updated");
}

/** 정국원 ↔ 수습국원 (super_admin 만). 트리거가 기록하지 않는 칸이라 감사 로그를 직접 남긴다 */
export async function setMemberPosition(f: FormData) {
  const position = f.get("position");
  if (position !== TRAINEE && position !== REGULAR) flash(PATH, "error");
  const { supabase, profile, target } = await superCtx(f);
  if (target.status !== "active") flash(PATH, "error");
  const { error } = await supabase.from("profiles").update({ position }).eq("id", target.id);
  if (error) console.error("[admin] member position failed", error.code);
  else
    await createAdminSupabase()?.from("admin_audit_logs").insert({
      actor_id: profile.id,
      action: "member.position",
      target_id: target.id,
      detail: { student_id: target.student_id, from: target.position, to: position },
    });
  flash(PATH, error ? errorCode(error.message) : "updated");
}

/** 권한 변경. super_admin 부여는 대상 학번을 다시 입력해야 한다 (별도 확인 절차) */
export async function setMemberRole(f: FormData) {
  const role = f.get("role");
  if (role !== "staff" && role !== "super_admin") flash(PATH, "error");
  const { supabase, profile, target } = await superCtx(f);
  if (target.status !== "active") flash(PATH, "error");
  if (role === "super_admin" && f.get("confirm") !== target.student_id) flash(PATH, "error");
  if (target.id === profile.id && role !== "super_admin") flash(PATH, "self");
  const { error } = await supabase.from("profiles").update({ role }).eq("id", target.id);
  if (error) console.error("[admin] member role failed", error.code);
  flash(PATH, error ? errorCode(error.message) : "updated");
}

export type ResetPasswordState = { tempPassword?: string; error?: string } | undefined;

/** 비밀번호 초기화 (super_admin 만): 임시 비밀번호를 만들어 service_role 로 설정하고 감사 로그를 남긴다 */
export async function resetMemberPassword(_prev: ResetPasswordState, f: FormData): Promise<ResetPasswordState> {
  const ctx = await adminContext("super");
  if (!ctx.ok) return { error: ctx.error };
  const id = uuid.safeParse(f.get("id"));
  if (!id.success) return { error: "잘못된 요청이에요." };
  const { data: target } = await ctx.supabase.from("profiles").select("*").eq("id", id.data).maybeSingle<Profile>();
  if (!target || (target.status !== "active" && target.status !== "inactive")) return { error: "초기화할 수 없는 계정이에요." };
  if (target.id === ctx.profile.id) return { error: "본인 비밀번호는 '내 계정'에서 바꿔 주세요." };

  const admin = createAdminSupabase();
  if (!admin) return { error: "서버 설정(SUPABASE_SERVICE_ROLE_KEY)이 없어 초기화할 수 없어요." };

  const tempPassword = generateTempPassword(target.student_id);
  const { error } = await admin.auth.admin.updateUserById(target.auth_user_id, { password: tempPassword });
  if (error) {
    console.error("[members] password reset failed", error.status);
    return { error: "초기화하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
  await admin.from("admin_audit_logs").insert({
    actor_id: ctx.profile.id,
    action: "member.password_reset",
    target_id: target.id,
    detail: { student_id: target.student_id, name: target.name },
  });
  return { tempPassword };
}
