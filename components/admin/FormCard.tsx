import type { ReactNode } from "react";
import Link from "next/link";

/** 추가/수정 폼 카드 (목록 대신 보여 줌) */
export function FormCard({
  title,
  closeHref,
  children,
}: {
  title: string;
  closeHref: string;
  children: ReactNode;
}) {
  return (
    <>
      <Link
        href={closeHref}
        className="mb-3 inline-flex min-h-10 items-center text-caption font-semibold text-brand"
      >
        ← 목록으로
      </Link>
      <section className="mb-6 rounded-card bg-surface p-5 shadow-card ring-1 ring-brand/20">
        {/* 닫기는 위의 '← 목록으로' 하나로 */}
        <h2 className="mb-4 text-body font-bold">{title}</h2>
        {children}
      </section>
    </>
  );
}
