import Link from "next/link";
import { ChevronRightIcon } from "@/components/common/Icons";
import type { Notice } from "@/types/database";

/** 홈 공지 한 줄: 누르면 공지 상세(첨부파일 포함)로 */
export function NoticeCard({ notice }: { notice: Notice }) {
  return (
    <Link href={`/notices/${notice.id}`} className="touch-target flex min-h-14 items-center gap-2 rounded-card bg-surface px-4 py-3 shadow-card active:bg-brand-soft">
      {notice.category && <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-caption font-semibold text-brand">{notice.category}</span>}
      <span className="min-w-0 flex-1 truncate text-body font-semibold">{notice.title}</span>
      {!!notice.attachments?.length && <span aria-label="첨부파일 있음" className="shrink-0 text-caption">📎</span>}
      <ChevronRightIcon aria-hidden="true" width={18} height={18} className="shrink-0 text-muted" />
    </Link>
  );
}
