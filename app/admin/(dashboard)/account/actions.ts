"use server";

import { adminContext } from "@/lib/admin/crud";
import { studentIdToInternalEmail } from "@/lib/auth/internalEmail";
import { createPublicSupabase } from "@/lib/supabase/public";
import { passwordChangeSchema } from "@/lib/validation/auth";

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
