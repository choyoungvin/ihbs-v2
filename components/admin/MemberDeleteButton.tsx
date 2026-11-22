"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonClass } from "@/components/common/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";

export function MemberDeleteButton({ id, studentId, name, tab }: { id: string; studentId: string; name: string; tab: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function remove() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/members/${id}`, { method: "DELETE" }).catch(() => null);
    const json = (await res?.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    setBusy(false);
    if (json?.ok) router.replace(`/admin/members?tab=${tab}&msg=deleted`);
    else setError(json?.error ?? "삭제하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonClass("danger", "", "sm")}>
        삭제
      </button>
      {open && (
        <ConfirmDialog
          message={`${name}(${studentId}) 계정을 삭제할까요?\n삭제하면 되돌릴 수 없어요.`}
          requireText={studentId}
          requireHint="확인을 위해 학번을 입력해 주세요."
          confirmLabel="삭제"
          tone="danger"
          busy={busy}
          error={error}
          onClose={() => {
            setOpen(false);
            setError(null);
          }}
          onConfirm={remove}
        />
      )}
    </>
  );
}
