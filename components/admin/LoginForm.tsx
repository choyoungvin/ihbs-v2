"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Banner } from "@/components/common/Banner";
import { TextField } from "@/components/forms/Field";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { loginAction } from "@/lib/auth/actions";

export function LoginForm({ notice }: { notice?: string }) {
  const [state, action] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="space-y-4" noValidate>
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
      <TextField label="비밀번호" name="password" type="password" autoComplete="current-password" maxLength={72} required />
      <SubmitButton pendingText="로그인 중…">로그인</SubmitButton>
      <p className="pt-2 text-center text-caption text-muted">
        아직 계정이 없나요?{" "}
        <Link href="/admin/signup" className="font-semibold text-brand underline-offset-2 hover:underline">
          방송국원 가입 신청
        </Link>
      </p>
    </form>
  );
}
