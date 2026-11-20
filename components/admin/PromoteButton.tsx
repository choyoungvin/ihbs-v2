"use client";

import { useRef } from "react";
import { buttonClass } from "@/components/common/Button";

/** 최고관리자 지정: 대상 학번을 다시 입력해야 제출된다 (서버에서도 일치 여부 검증) */
export function PromoteButton({ id, studentId, name, action }: { id: string; studentId: string; name: string; action: (f: FormData) => Promise<void> }) {
  const confirmRef = useRef<HTMLInputElement>(null);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="role" value="super_admin" />
      <input type="hidden" name="confirm" ref={confirmRef} />
      <button
        type="submit"
        className={buttonClass("secondary", "min-h-10 px-3 text-caption")}
        onClick={(e) => {
          const typed = window.prompt(`${name}님에게 최고관리자 권한(방송국원 계정 관리 포함)을 부여합니다.\n확인을 위해 학번(${studentId})을 입력해 주세요.`);
          if (typed === null || typed.trim() !== studentId) {
            e.preventDefault();
            if (typed !== null) window.alert("학번이 일치하지 않아 취소했어요.");
            return;
          }
          confirmRef.current!.value = typed.trim();
        }}
      >
        최고관리자 지정
      </button>
    </form>
  );
}
