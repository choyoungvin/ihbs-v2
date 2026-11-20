"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonClass } from "@/components/common/Button";

export function MemberDeleteButton({ id, studentId, name, tab }: { id: string; studentId: string; name: string; tab: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function onClick() {
    const typed = window.prompt(`${name}(${studentId}) 계정을 삭제하면 되돌릴 수 없어요.\n확인을 위해 학번을 입력해 주세요.`);
    if (typed === null) return;
    if (typed.trim() !== studentId) return window.alert("학번이 일치하지 않아 취소했어요.");
    setBusy(true);
    const res = await fetch(`/api/admin/members/${id}`, { method: "DELETE" }).catch(() => null);
    const json = (await res?.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    setBusy(false);
    if (json?.ok) router.replace(`/admin/members?tab=${tab}&msg=deleted`);
    else window.alert(json?.error ?? "삭제하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  return (
    <button type="button" onClick={onClick} disabled={busy} className={buttonClass("danger", "min-h-10 px-3 text-caption")}>
      {busy ? "삭제 중…" : "삭제"}
    </button>
  );
}
