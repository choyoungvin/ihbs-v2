"use client";

import { useEffect, useRef } from "react";
import { changePasswordAction } from "@/app/admin/(dashboard)/account/actions";
import { Banner } from "@/components/common/Banner";
import { TextField } from "@/components/forms/Field";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { useNoResetAction } from "@/components/forms/useNoResetAction";

export function PasswordChangeForm({ studentId }: { studentId: string }) {
  const [state, onSubmit, pending] = useNoResetAction(changePasswordAction, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);
  const err = state?.fieldErrors ?? {};
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4" noValidate>
      {state?.ok && <Banner tone="success">비밀번호를 바꿨어요. 다른 기기에서는 다시 로그인해야 해요.</Banner>}
      {state?.error && <Banner tone="danger">{state.error}</Banner>}
      {/* 비밀번호 관리자가 어느 계정의 비밀번호인지 알 수 있게 */}
      <input type="text" name="username" value={studentId} autoComplete="username" readOnly hidden />
      <TextField label="현재 비밀번호" name="currentPassword" type="password" autoComplete="current-password" maxLength={72} required error={err.currentPassword} />
      <TextField
        label="새 비밀번호"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        maxLength={72}
        required
        hint="8자 이상, 숫자만은 안 돼요. 학번이 들어가면 안 돼요."
        error={err.newPassword}
      />
      <TextField label="새 비밀번호 확인" name="newPasswordConfirm" type="password" autoComplete="new-password" maxLength={72} required error={err.newPasswordConfirm} />
      <SubmitButton pending={pending} pendingText="변경 중…">
        비밀번호 변경
      </SubmitButton>
    </form>
  );
}
