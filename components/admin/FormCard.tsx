import type { ReactNode } from "react";
import Link from "next/link";
import { CloseIcon } from "@/components/common/Icons";

/** 추가/수정 폼을 목록 위에 띄우는 카드 */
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
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-body font-bold">{title}</h2>
          <Link
            href={closeHref}
            aria-label="닫기"
            className="touch-target -mr-2 flex size-10 items-center justify-center rounded-full text-text active:bg-background"
          >
            <CloseIcon width={22} height={22} strokeWidth={2.2} />
          </Link>
        </div>
        {children}
      </section>
    </>
  );
}
