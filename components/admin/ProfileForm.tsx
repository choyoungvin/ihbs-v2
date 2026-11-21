"use client";

import { updateProfileAction } from "@/app/admin/(dashboard)/account/actions";
import { Banner } from "@/components/common/Banner";
import { TextField } from "@/components/forms/Field";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { useNoResetAction } from "@/components/forms/useNoResetAction";

export function ProfileForm({ name, department }: { name: string; department: string | null }) {
  const [state, onSubmit, pending] = useNoResetAction(updateProfileAction, undefined);
  const err = state?.fieldErrors ?? {};
  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {state?.ok && <Banner tone="success">저장했어요.</Banner>}
      {state?.error && <Banner tone="danger">{state.error}</Banner>}
      <TextField label="이름" name="name" defaultValue={name} autoComplete="name" maxLength={30} required error={err.name} />
      <TextField label="부서" name="department" defaultValue={department ?? ""} optional maxLength={50} placeholder="예: 아나운서부" error={err.department} />
      <SubmitButton pending={pending} pendingText="저장 중…">
        저장
      </SubmitButton>
    </form>
  );
}
