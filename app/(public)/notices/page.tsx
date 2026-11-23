import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/admin/Pagination";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/States";
import { parsePage } from "@/lib/admin/pagination";
import { getPublicNoticePage } from "@/lib/supabase/queries";
import { formatKstDotDate } from "@/lib/time/kst";
import { noticeFileOpen } from "@/lib/notices/attachments";
import { categoryTone } from "@/lib/notices/categories";
import type { Notice } from "@/types/database";

export const metadata: Metadata = { title: "공지사항" };
export const dynamic = "force-dynamic";

const NOTICE_PAGE_SIZE = 10;
// 이미지는 본문에 보이므로 첨부 개수는 문서만 센다
const docCount = (n: Notice) => (n.attachments ?? []).filter((f) => noticeFileOpen(f.path) !== "image").length;

export default async function NoticesPage({ searchParams }: PageProps<"/notices">) {
  const page = parsePage((await searchParams).page);
  const { rows, total, totalPages } = await getPublicNoticePage(page);
  return (
    <div>
      <PageHeader eyebrow="Notice" title="공지사항" />
      {rows.length === 0 ? (
        <EmptyState title="등록된 공지가 없어요" />
      ) : (
        <div className="overflow-hidden rounded-card bg-surface shadow-card">
          <div className="grid grid-cols-[2.75rem_1fr_auto] gap-3 border-b border-line bg-background px-4 py-2.5 text-caption font-semibold text-muted">
            <span className="text-center">번호</span>
            <span>제목</span>
            <span>작성일</span>
          </div>
          <ul className="divide-y divide-line">
            {rows.map((n, i) => (
              <li key={n.id}>
                <Link href={`/notices/${n.id}`} className="grid min-h-14 grid-cols-[2.75rem_1fr_auto] items-center gap-3 px-4 py-3 active:bg-brand-soft">
                  <span className="text-center text-caption tabular-nums text-muted">{total - (page - 1) * NOTICE_PAGE_SIZE - i}</span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-[0.9375rem] font-semibold leading-snug">
                      {n.category && <span className={`mr-1.5 inline-block rounded px-1.5 py-px align-[1px] text-caption font-semibold ${categoryTone(n.category)}`}>{n.category}</span>}
                      {n.title}
                    </span>
                    {docCount(n) > 0 && <span className="mt-0.5 block text-caption text-muted">첨부 {docCount(n)}</span>}
                  </span>
                  <span className="text-caption tabular-nums text-muted">{formatKstDotDate(n.created_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Pagination base="/notices" page={page} totalPages={totalPages} />
    </div>
  );
}
