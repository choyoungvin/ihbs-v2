"use client";

import { startTransition, useActionState, type FormEvent } from "react";

/**
 * React 19 의 <form action> 은 제출 후 입력값을 자동으로 비운다.
 * 검증 오류 때 입력이 사라지지 않도록 onSubmit 으로 서버 액션을 호출한다.
 */
export function useNoResetAction<S>(action: (state: Awaited<S>, form: FormData) => S | Promise<S>, initial: Awaited<S>) {
  const [state, dispatch, pending] = useActionState(action, initial);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
  return [state, onSubmit, pending] as const;
}
