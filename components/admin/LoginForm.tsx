"use client";

import Link from "next/link";
import { PasswordField } from "@/components/forms/PasswordField";
import { Banner } from "@/components/common/Banner";
import { TextField } from "@/components/forms/Field";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { useNoResetAction } from "@/components/forms/useNoResetAction";
import { loginAction } from "@/lib/auth/actions";

export function LoginForm({ notice }: { notice?: string }) {
  const [state, onSubmit, pending] = useNoResetAction(loginAction, undefined);
  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {notice && !state?.error && <Banner tone="warning">{notice}</Banner>}
      {state?.error && <Banner tone="danger">{state.error}</Banner>}
      <TextField
        label="학번"
        name="studentId"
        inputMode="numeric"
        autoComplete="username"
        pattern="[0-9]*"
        maxLength={10}
        required
        placeholder="학번 숫자만 입력"
      />
      <PasswordField label="비밀번호" name="password" autoComplete="current-password" maxLength={72} required />
      <SubmitButton pending={pending} pendingText="로그인 중…">로그인</SubmitButton>
      <p className="pt-2 text-center text-caption text-muted">
        아직 계정이 없나요?{" "}
        <Link href="/admin/signup" className="font-semibold text-brand underline-offset-2 hover:underline">
          방송국원 가입 신청
        </Link>
      </p>
    </form>
  );
}
