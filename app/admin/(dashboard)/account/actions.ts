"use server";

import { adminContext } from "@/lib/admin/crud";
import { studentIdToInternalEmail } from "@/lib/auth/internalEmail";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createPublicSupabase } from "@/lib/supabase/public";
import { passwordChangeSchema, profileSchema } from "@/lib/validation/auth";
import { revalidatePath } from "next/cache";

export type PasswordChangeState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> } | undefined;

/** 내 비밀번호 변경: 현재 비밀번호를 다시 확인한 뒤 변경하고, 다른 기기의 로그인은 끊는다 */
export async function changePasswordAction(_prev: PasswordChangeState, form: FormData): Promise<PasswordChangeState> {
  const ctx = await adminContext();
  if (!ctx.ok) return { error: ctx.error };
  const { student_id } = ctx.profile;

  const parsed = passwordChangeSchema(student_id).safeParse({
    currentPassword: form.get("currentPassword"),
    newPassword: form.get("newPassword"),
    newPasswordConfirm: form.get("newPasswordConfirm"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { error: "입력 내용을 확인해 주세요.", fieldErrors };
  }
  const { currentPassword, newPassword } = parsed.data;

  // 현재 세션 쿠키를 건드리지 않도록 세션 저장 없는 별도 클라이언트로 현재 비밀번호 확인
  const verifier = createPublicSupabase();
  const { error: authError } = await verifier.auth.signInWithPassword({ email: studentIdToInternalEmail(student_id), password: currentPassword });
  if (authError) {
    if (authError.status === 429) return { error: "요청이 많습니다. 잠시 후 다시 시도해 주세요." };
    return { error: "입력 내용을 확인해 주세요.", fieldErrors: { currentPassword: "현재 비밀번호가 올바르지 않습니다." } };
  }
  await verifier.auth.signOut({ scope: "local" });

  const { error } = await ctx.supabase.auth.updateUser({ password: newPassword });
  if (error) {
    if (error.code === "weak_password") return { error: "비밀번호가 너무 약합니다. 영문·숫자·기호를 섞어 더 길게 만들어 주세요." };
    if (error.code === "same_password") return { error: "현재 비밀번호와 다른 비밀번호를 입력해 주세요." };
    console.error("[account] password change failed", error.code ?? error.status);
    return { error: "비밀번호를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
  await ctx.supabase.auth.signOut({ scope: "others" });
  return { ok: true };
}

export type ProfileState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> } | undefined;

/**
 * 내 이름·부서 수정. profiles 는 본인 UPDATE 정책이 없어서(권한·상태 보호) 서버에서
 * 로그인 사용자를 다시 확인한 뒤 service_role 로 본인 행의 name/department 만 바꾼다.
 */
export async function updateProfileAction(_prev: ProfileState, form: FormData): Promise<ProfileState> {
  const ctx = await adminContext();
  if (!ctx.ok) return { error: ctx.error };
  const parsed = profileSchema.safeParse({ name: form.get("name"), department: form.get("department") ?? "" });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { error: "입력 내용을 확인해 주세요.", fieldErrors };
  }
  const name = parsed.data.name;
  const department = parsed.data.department || null;
  const me = ctx.profile;
  if (name === me.name && department === me.department) return { ok: true };

  const admin = createAdminSupabase();
  if (!admin) return { error: "서버 설정(SUPABASE_SERVICE_ROLE_KEY)이 없어 저장할 수 없어요." };
  const { error } = await admin.from("profiles").update({ name, department }).eq("id", me.id);
  if (error) {
    console.error("[account] profile update failed", error.code);
    return { error: "저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
  await admin.from("admin_audit_logs").insert({
    actor_id: me.id,
    action: "member.profile",
    target_id: me.id,
    detail: { student_id: me.student_id, from: { name: me.name, department: me.department }, to: { name, department } },
  });
  revalidatePath("/admin", "layout");
  return { ok: true };
}
