"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonClass } from "@/components/common/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";

/** reject: 승인 대기 '거절' = 신청 삭제 (학번 입력 없이 확인만) */
export function MemberDeleteButton({ id, studentId, name, tab, reject = false }: { id: string; studentId: string; name: string; tab: string; reject?: boolean }) {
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
    if (json?.ok) router.replace(`/admin/members?tab=${tab}&msg=${reject ? "rejected" : "deleted"}`);
    else setError(json?.error ?? "삭제하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonClass("danger", "", "sm")}>
        {reject ? "거절" : "삭제"}
      </button>
      {open && (
        <ConfirmDialog
          message={reject ? `${name}(${studentId})님의 가입 신청을 거절할까요?\n신청 정보가 삭제되고, 다시 가입 신청할 수 있어요.` : `${name}(${studentId}) 계정을 삭제할까요?\n삭제하면 되돌릴 수 없어요.`}
          requireText={reject ? undefined : studentId}
          requireHint={reject ? undefined : "확인을 위해 학번을 입력해 주세요."}
          confirmLabel={reject ? "거절" : "삭제"}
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
