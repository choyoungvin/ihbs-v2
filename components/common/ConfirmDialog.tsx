"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { buttonClass } from "@/components/common/Button";
import { inputClass } from "@/components/forms/Field";

type Props = {
  message: string;
  confirmLabel?: string;
  tone?: "primary" | "danger";
  /** 입력해야 확인이 눌리는 값 (예: 학번) */
  requireText?: string;
  requireHint?: string;
  error?: string | null;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
  /** 메시지 아래 추가 선택 항목 (예: 승인할 때 정국원/수습국원) */
  children?: React.ReactNode;
};

/**
 * 브라우저 기본 confirm/prompt 대신 쓰는 앱 디자인 확인 창.
 * 열릴 때만 body 에 붙인다 (폼 안에서 써도 폼이 중첩되지 않게).
 */
export function ConfirmDialog({ message, confirmLabel = "확인", tone = "primary", requireText, requireHint, error, busy, onConfirm, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState("");
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const ok = !requireText || typed.trim() === requireText;

  return createPortal(
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-auto w-[calc(100%-40px)] max-w-sm rounded-card bg-surface p-6 text-text shadow-card backdrop:bg-black/45"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ok && !busy) onConfirm();
        }}
      >
        <p className="whitespace-pre-line text-body leading-relaxed">{message}</p>
        {children}
        {requireText && (
          <div className="mt-4 space-y-1.5">
            {requireHint && <p className="text-caption text-muted">{requireHint}</p>}
            <input
              autoFocus
              inputMode="numeric"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={requireText}
              aria-label={requireHint ?? "확인 입력"}
              className={inputClass}
            />
          </div>
        )}
        {error && (
          <p role="alert" className="mt-3 text-caption text-danger">
            {error}
          </p>
        )}
        <div className="mt-6 grid grid-cols-2 gap-2">
          <button type="button" onClick={onClose} className={buttonClass("secondary", "min-h-12")}>
            취소
          </button>
          <button type="submit" disabled={!ok || busy} autoFocus={!requireText} className={buttonClass(tone, "min-h-12")}>
            {busy ? "처리 중…" : confirmLabel}
          </button>
        </div>
      </form>
    </dialog>,
    document.body,
  );
}
