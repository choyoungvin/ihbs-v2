"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { buttonClass } from "@/components/common/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";

const OPTIONS = ["수습국원", "정국원"] as const;

function Inner({ who }: { who: string }) {
  const { pending } = useFormStatus();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<(typeof OPTIONS)[number]>("수습국원");
  const submitRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <input type="hidden" name="position" value={position} />
      <button type="button" disabled={pending} onClick={() => setOpen(true)} className={buttonClass("primary", "", "sm")}>
        {pending ? "처리 중…" : "승인"}
      </button>
      <button ref={submitRef} type="submit" hidden tabIndex={-1} aria-hidden="true" />
      {open && (
        <ConfirmDialog
          message={`${who}님의 가입을 승인할까요?`}
          confirmLabel={`${position}으로 승인`}
          onClose={() => setOpen(false)}
          onConfirm={() => {
            setOpen(false);
            submitRef.current?.form?.requestSubmit(submitRef.current);
          }}
        >
          <div role="radiogroup" aria-label="승인 후 구분" className="mt-4 grid grid-cols-2 gap-2">
            {OPTIONS.map((o) => (
              <button
                key={o}
                type="button"
                role="radio"
                aria-checked={position === o}
                onClick={() => setPosition(o)}
                className={`min-h-11 rounded-control text-body font-semibold ring-1 transition ${position === o ? "bg-brand-soft text-brand ring-brand" : "bg-surface text-muted ring-line"}`}
              >
                {o}
              </button>
            ))}
          </div>
        </ConfirmDialog>
      )}
    </>
  );
}

/** 가입 승인: 확인 창에서 정국원/수습국원을 바로 고른다 (기본 수습국원) */
export function ApproveMemberButton({ id, who, action }: { id: string; who: string; action: (f: FormData) => Promise<void> }) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <Inner who={who} />
    </form>
  );
}
