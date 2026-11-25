"use client";

import Link from "next/link";
import { PasswordField } from "@/components/forms/PasswordField";
import { Banner } from "@/components/common/Banner";
import { CheckboxField, TextField } from "@/components/forms/Field";
import { Honeypot } from "@/components/forms/Honeypot";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { useNoResetAction } from "@/components/forms/useNoResetAction";
import { Turnstile } from "@/components/forms/Turnstile";
import { signupAction } from "@/lib/auth/actions";

export function SignupForm() {
  const [state, onSubmit, pending] = useNoResetAction(signupAction, undefined);
  const fe = state?.fieldErrors ?? {};
  return (
    <form onSubmit={onSubmit} className="relative space-y-4" noValidate>
      {state?.error && <Banner tone="danger">{state.error}</Banner>}
      <TextField label="학번" name="studentId" inputMode="numeric" autoComplete="username" maxLength={10} required error={fe.studentId} hint="숫자 6~10자리" />
      <TextField label="이름" name="name" autoComplete="name" maxLength={30} required error={fe.name} />
      <TextField label="부서" name="department" maxLength={50} optional error={fe.department} placeholder="예: 아나운서부" />
      <PasswordField
        label="비밀번호"
        name="password"
        autoComplete="new-password"
        maxLength={72}
        required
        error={fe.password}
        hint="8자 이상, 숫자만으로 된 비밀번호와 학번이 들어간 비밀번호는 사용할 수 없어요."
      />
      <PasswordField label="비밀번호 확인" name="passwordConfirm" autoComplete="new-password" maxLength={72} required error={fe.passwordConfirm} />
      <div className="rounded-control bg-background p-4 text-caption text-muted">
        <p className="font-semibold text-text">개인정보 수집·이용 안내</p>
        <p className="mt-1">수집 항목: 학번, 이름, 부서 · 목적: 방송국원 계정 관리 · 보관: 탈퇴 또는 계정 삭제 시까지</p>
        <a href="/privacy" target="_blank" rel="noopener" className="mt-2 inline-block font-semibold text-brand underline-offset-2 hover:underline">
          개인정보 처리방침 보기
        </a>
      </div>
      <CheckboxField name="agree" label="개인정보 수집·이용에 동의합니다 (필수)" required error={fe.agree} />
      <Honeypot />
      <Turnstile />
      <SubmitButton pending={pending} pendingText="신청 중…">가입 신청</SubmitButton>
      <p className="text-center text-caption text-muted">
        이미 계정이 있나요?{" "}
        <Link href="/admin/login" className="font-semibold text-brand hover:underline">
          로그인
        </Link>
      </p>
    </form>
  );
}
