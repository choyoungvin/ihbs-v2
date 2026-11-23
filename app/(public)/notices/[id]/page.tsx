import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DownloadIcon, ExternalIcon } from "@/components/common/Icons";
import { formatBytes, noticeFileOpen } from "@/lib/notices/attachments";
import { categoryTone } from "@/lib/notices/categories";
import { getPublicNotice } from "@/lib/supabase/queries";
import { formatKstDotDate } from "@/lib/time/kst";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/notices/[id]">): Promise<Metadata> {
  const n = await getPublicNotice((await params).id);
  return { title: n?.title ?? "공지사항" };
}

export default async function NoticeDetailPage({ params }: PageProps<"/notices/[id]">) {
  const { id } = await params;
  const n = await getPublicNotice(id);
  if (!n) notFound();
  const files = (n.attachments ?? []).map((f, i) => ({ ...f, href: `/api/notices/${n.id}/files/${i}`, open: noticeFileOpen(f.path) }));
  // 이미지는 본문에만 보여 주고, 첨부 목록에는 문서(한글·엑셀·PDF 등)만
  const images = files.filter((f) => f.open === "image");
  const docs = files.filter((f) => f.open !== "image");

  return (
    <div className="space-y-4">
      <Link href="/notices" className="inline-flex min-h-9 items-center text-caption font-semibold text-muted">
        ← 목록으로
      </Link>
      <article className="rounded-card bg-surface shadow-card">
        <header className="border-b border-line px-5 py-4">
          {n.category && <span className={`inline-block rounded px-1.5 py-px text-caption font-semibold ${categoryTone(n.category)}`}>{n.category}</span>}
          <h1 className="mt-1 text-title font-bold leading-snug">{n.title}</h1>
          <p className="mt-1.5 text-caption tabular-nums text-muted">{formatKstDotDate(n.created_at)}</p>
        </header>
        <div className="space-y-4 px-5 py-5">
          <p className="whitespace-pre-wrap text-[0.9375rem] leading-relaxed">{n.content}</p>
          {images.map((f) => (
            // 누르면 새 탭에서 원본 크기로, 꾹 누르면 기기 기본 메뉴(저장·복사·새 탭에서 열기)
            <a key={f.path} href={f.href} target="_blank" rel="noopener" className="block [-webkit-touch-callout:default]">
              {/* 서버가 짧은 signed URL 로 넘겨주는 주소라 next/image 최적화를 쓰지 않는다 */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.href} alt={f.name} loading="lazy" className="w-full select-auto rounded-control ring-1 ring-line [-webkit-touch-callout:default]" />
            </a>
          ))}
        </div>
      </article>
      {docs.length > 0 && (
        <section aria-label="첨부파일" className="rounded-card bg-surface shadow-card">
          <h2 className="border-b border-line px-5 py-3 text-caption font-semibold text-muted">첨부파일 {docs.length}</h2>
          <ul className="divide-y divide-line">
            {docs.map((f) => (
              <li key={f.path}>
                {/* 줄 전체를 누르면 받기(문서) 또는 브라우저에서 열기(PDF·텍스트) */}
                <a
                  href={f.href}
                  target={f.open === "download" ? undefined : "_blank"}
                  rel="noopener"
                  aria-label={`${f.name} ${f.open === "download" ? "내려받기" : "열기 (새 창)"}`}
                  className="flex items-center gap-3 px-5 py-3 transition active:bg-brand-soft"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.9375rem] font-semibold">{f.name}</span>
                    <span className="text-caption tabular-nums text-muted">{formatBytes(f.size)}</span>
                  </span>
                  <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                    {f.open === "download" ? <DownloadIcon width={18} height={18} /> : <ExternalIcon width={17} height={17} />}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
