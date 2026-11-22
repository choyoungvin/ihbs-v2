"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { buttonClass } from "@/components/common/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";

/** 서버 액션 폼 안에서 사용: 앱 디자인 확인 창에서 '확인'을 눌러야 제출된다 */
export function ConfirmButton({
  message,
  children,
  variant = "secondary",
  className = "",
  name,
  value,
  confirmLabel = "확인",
}: {
  message: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  className?: string;
  name?: string;
  value?: string;
  confirmLabel?: string;
}) {
  const { pending } = useFormStatus();
  const [open, setOpen] = useState(false);
  const submitRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button type="button" disabled={pending} onClick={() => setOpen(true)} className={buttonClass(variant, className, "sm")}>
        {pending ? "처리 중…" : children}
      </button>
      <button ref={submitRef} type="submit" name={name} value={value} hidden tabIndex={-1} aria-hidden="true" />
      {open && (
        <ConfirmDialog
          message={message}
          confirmLabel={confirmLabel}
          tone={variant === "danger" ? "danger" : "primary"}
          onClose={() => setOpen(false)}
          onConfirm={() => {
            setOpen(false);
            submitRef.current?.form?.requestSubmit(submitRef.current);
          }}
        />
      )}
    </>
  );
}
