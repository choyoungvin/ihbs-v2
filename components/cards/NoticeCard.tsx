import { ChevronRightIcon } from "@/components/common/Icons";
import type { Notice } from "@/types/database";

export function NoticeCard({ notice }: { notice: Notice }) {
  return (
    <details className="group rounded-card bg-surface shadow-card">
      {/* 사파리 기본 삼각형(::-webkit-details-marker)은 list-none 으로 안 숨겨져 따로 숨긴다 */}
      <summary className="touch-target flex min-h-14 cursor-pointer list-none items-center gap-2 px-4 py-3 [&::-webkit-details-marker]:hidden">
        {notice.category && <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-caption font-semibold text-brand">{notice.category}</span>}
        <span className="min-w-0 flex-1 truncate text-body font-semibold">{notice.title}</span>
        <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background text-muted">
          <ChevronRightIcon width={18} height={18} className="rotate-90 transition-transform group-open:-rotate-90" />
        </span>
      </summary>
      <p className="whitespace-pre-wrap px-4 pb-4 text-[0.9375rem] leading-relaxed text-muted">{notice.content}</p>
    </details>
  );
}
