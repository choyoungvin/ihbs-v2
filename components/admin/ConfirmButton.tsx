"use client";

import { useFormStatus } from "react-dom";
import { buttonClass } from "@/components/common/Button";

/** 서버 액션 폼 안에서 사용: 확인 창에서 '확인'을 눌러야 제출된다 */
export function ConfirmButton({
  message,
  children,
  variant = "secondary",
  className = "min-h-10 px-3 text-caption",
  name,
  value,
}: {
  message: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={buttonClass(variant, className)}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {pending ? "처리 중…" : children}
    </button>
  );
}
