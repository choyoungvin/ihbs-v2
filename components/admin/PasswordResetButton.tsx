"use client";

import { useActionState } from "react";
import { ConfirmButton } from "@/components/admin/ConfirmButton";

type ResetState = { tempPassword?: string; error?: string } | undefined;

/** 최고관리자: 국원 비밀번호를 임시 비밀번호로 초기화. 임시 비밀번호는 이 화면에서 한 번만 보인다 */
export function PasswordResetButton({ id, name, action }: { id: string; name: string; action: (s: ResetState, f: FormData) => Promise<ResetState> }) {
  const [state, dispatch] = useActionState(action, undefined);
  if (state?.tempPassword)
    return (
      <div role="status" className="col-span-2 w-72 max-w-full whitespace-normal rounded-control bg-brand-soft p-3 text-caption">
        <p>
          임시 비밀번호: <code className="select-all rounded bg-surface px-1.5 py-0.5 font-mono text-body font-bold">{state.tempPassword}</code>
        </p>
        <p className="mt-1 text-muted">새로 고침하면 다시 볼 수 없어요. {name}님에게 직접 전달하고, 로그인 후 &lsquo;내 계정&rsquo;에서 바꾸도록 안내해 주세요.</p>
      </div>
    );
  return (
    <form action={dispatch}>
      <input type="hidden" name="id" value={id} />
      <ConfirmButton message={`${name}님의 비밀번호를 임시 비밀번호로 초기화할까요? 지금 비밀번호로는 더 이상 로그인할 수 없어요.`}>비밀번호 초기화</ConfirmButton>
      {state?.error && (
        <p className="mt-1 text-caption text-danger" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
