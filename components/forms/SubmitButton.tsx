"use client";

import { useFormStatus } from "react-dom";
import { buttonClass } from "@/components/common/Button";

export function SubmitButton({
  children,
  pendingText = "처리 중…",
  variant = "primary",
  className = "w-full",
  disabled,
  pending: pendingProp,
}: {
  children: React.ReactNode;
  pendingText?: string;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  className?: string;
  disabled?: boolean;
  /** onSubmit 방식 폼에서는 직접 전달 */
  pending?: boolean;
}) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <button type="submit" disabled={pending || disabled} aria-busy={pending} className={buttonClass(variant, className)}>
      {pending ? pendingText : children}
    </button>
  );
}
