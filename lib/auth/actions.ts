"use server";

import { redirect } from "next/navigation";
import { isActiveStaff } from "@/lib/auth/permissions";
import { studentIdToInternalEmail } from "@/lib/auth/internalEmail";
import { getClientIp } from "@/lib/security/clientIp";
import { clearLoginFailures, isLoginLocked, LOCK_MINUTES, recordLoginFailure } from "@/lib/security/loginLimit";
import { isHoneypotFilled, verifyTurnstile } from "@/lib/security/turnstile";
import { createServerSupabase } from "@/lib/supabase/server";
import { loginSchema, signupSchema } from "@/lib/validation/auth";
import type { Profile } from "@/types/database";

export type AuthFormState = { error?: string; fieldErrors?: Record<string, string> } | undefined;

const LOGIN_FAILED = "학번 또는 비밀번호가 올바르지 않습니다.";
const NOT_CONNECTED = "서버 연결 설정이 아직 완료되지 않았습니다. 관리자에게 문의해 주세요.";

export async function loginAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({ studentId: form.get("studentId"), password: form.get("password") });
  if (!parsed.success) return { error: LOGIN_FAILED };

  const supabase = await createServerSupabase();
  if (!supabase) return { error: NOT_CONNECTED };

  // 비밀번호 대입 방지: 학번·IP 별 연속 실패가 많으면 잠시 막는다 (학번이 있는지는 알려 주지 않음)
  const { studentId } = parsed.data;
  const ip = await getClientIp();
  if (await isLoginLocked(studentId, ip)) return { error: `로그인 시도가 너무 많아요. ${LOCK_MINUTES}분 뒤에 다시 시도해 주세요.` };

  const { data, error } = await supabase.auth.signInWithPassword({
    email: studentIdToInternalEmail(studentId),
    password: parsed.data.password,
  });
  if (error || !data.user) {
    await recordLoginFailure(studentId, ip);
    return { error: LOGIN_FAILED };
  }
  await clearLoginFailures(studentId);

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("auth_user_id", data.user.id)
    .maybeSingle<Pick<Profile, "role" | "status">>();

  if (profile?.status === "pending") redirect("/admin/pending");
  if (!isActiveStaff(profile)) {
    await supabase.auth.signOut();
    return { error: "현재 이용할 수 없는 계정입니다. 최고관리자에게 문의해 주세요." };
  }
  redirect("/admin");
}

export async function signupAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  // 봇: 성공한 것처럼 보이게 하고 아무것도 하지 않는다
  if (isHoneypotFilled(form)) redirect("/admin/login");

  const parsed = signupSchema.safeParse({
    studentId: form.get("studentId"),
    name: form.get("name"),
    department: form.get("department") ?? "",
    password: form.get("password"),
    passwordConfirm: form.get("passwordConfirm"),
    agree: form.get("agree"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { error: "입력 내용을 확인해 주세요.", fieldErrors };
  }

  if (!(await verifyTurnstile(form.get("cf-turnstile-response"), await getClientIp()))) {
    return { error: "자동 입력 방지 확인에 실패했습니다. 다시 시도해 주세요." };
  }

  const supabase = await createServerSupabase();
  if (!supabase) return { error: NOT_CONNECTED };

  const { studentId, name, department, password } = parsed.data;
  // role/status 는 보내지 않는다. DB 트리거가 staff/pending 으로 강제한다.
  const { error } = await supabase.auth.signUp({
    email: studentIdToInternalEmail(studentId),
    password,
    options: { data: { student_id: studentId, name, department: department || null } },
  });

  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return { error: "이미 가입 신청된 학번입니다." };
    }
    if (error.code === "weak_password") {
      return { error: "비밀번호가 너무 약합니다. 영문·숫자·기호를 섞어 더 길게 만들어 주세요." };
    }
    if (error.code === "over_request_rate_limit" || error.status === 429) {
      return { error: "요청이 많습니다. 잠시 후 다시 시도해 주세요." };
    }
    console.error("[signup] failed", error.code ?? error.status);
    return { error: "가입 신청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }
  redirect("/admin/pending?new=1");
}

export async function logoutAction() {
  const supabase = await createServerSupabase();
  await supabase?.auth.signOut();
  redirect("/admin/login");
}

/** 승인 대기 화면의 '확인': 대기 중 세션은 정리하고 홈으로 (승인 후 다시 로그인) */
export async function leavePendingAction() {
  const supabase = await createServerSupabase();
  await supabase?.auth.signOut();
  redirect("/");
}
