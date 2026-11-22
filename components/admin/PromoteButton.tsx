"use client";

import { useRef, useState } from "react";
import { buttonClass } from "@/components/common/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";

/** 최고관리자 지정: 대상 학번을 다시 입력해야 제출된다 (서버에서도 일치 여부 검증) */
export function PromoteButton({ id, studentId, name, action }: { id: string; studentId: string; name: string; action: (f: FormData) => Promise<void> }) {
  const formRef = useRef<HTMLFormElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <form ref={formRef} action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="role" value="super_admin" />
      <input type="hidden" name="confirm" ref={confirmRef} />
      <button type="button" onClick={() => setOpen(true)} className={buttonClass("secondary", "", "sm")}>
        최고관리자 지정
      </button>
      {open && (
        <ConfirmDialog
          message={`${name}님에게 최고관리자 권한(방송국원 계정 관리 포함)을 부여할까요?`}
          requireText={studentId}
          requireHint={`확인을 위해 학번(${studentId})을 입력해 주세요.`}
          confirmLabel="지정"
          onClose={() => setOpen(false)}
          onConfirm={() => {
            confirmRef.current!.value = studentId;
            setOpen(false);
            formRef.current?.requestSubmit();
          }}
        />
      )}
    </form>
  );
}
