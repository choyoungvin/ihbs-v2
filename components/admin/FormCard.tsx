import type { ReactNode } from "react";
import Link from "next/link";

/** 추가/수정 폼을 목록 위에 띄우는 카드 */
export function FormCard({ title, closeHref, children }: { title: string; closeHref: string; children: ReactNode }) {
  return (
    <section className="mb-6 rounded-card bg-surface p-5 shadow-card ring-1 ring-brand/20">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-body font-bold">{title}</h2>
        <Link href={closeHref} className="touch-target inline-flex min-h-11 items-center px-2 text-caption font-semibold text-muted">
          닫기
        </Link>
      </div>
      {children}
    </section>
  );
}
