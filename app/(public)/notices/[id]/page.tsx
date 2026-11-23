import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass } from "@/components/common/Button";
import { formatBytes, noticeFileOpen } from "@/lib/notices/attachments";
import { getPublicNotice } from "@/lib/supabase/queries";
import { formatKstDotDate } from "@/lib/time/kst";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/notices/[id]">): Promise<Metadata> {
  const n = await getPublicNotice((await params).id);
  return { title: n?.title ?? "공지 · 안내" };
}

export default async function NoticeDetailPage({ params }: PageProps<"/notices/[id]">) {
  const { id } = await params;
  const n = await getPublicNotice(id);
  if (!n) notFound();
  const files = (n.attachments ?? []).map((f, i) => ({ ...f, href: `/api/notices/${n.id}/files/${i}`, open: noticeFileOpen(f.path) }));
  const images = files.filter((f) => f.open === "image");

  return (
    <div className="space-y-4">
      <Link href="/notices" className="inline-flex min-h-9 items-center text-caption font-semibold text-muted">
        ← 목록으로
      </Link>
      <article className="rounded-card bg-surface shadow-card">
        <header className="border-b border-line px-5 py-4">
          {n.category && <p className="text-caption font-semibold text-brand">{n.category}</p>}
          <h1 className="mt-0.5 text-title font-bold leading-snug">{n.title}</h1>
          <p className="mt-1.5 font-mono text-caption text-muted">{formatKstDotDate(n.created_at)}</p>
        </header>
        <div className="space-y-4 px-5 py-5">
          <p className="whitespace-pre-wrap text-[0.9375rem] leading-relaxed">{n.content}</p>
          {images.map((f) => (
            // 첨부 이미지는 서버가 짧은 signed URL 로 넘겨주는 주소라 next/image 최적화를 쓰지 않는다
            // eslint-disable-next-line @next/next/no-img-element
            <img key={f.path} src={f.href} alt={f.name} loading="lazy" className="w-full rounded-control ring-1 ring-line" />
          ))}
        </div>
      </article>
      {files.length > 0 && (
        <section aria-label="첨부파일" className="rounded-card bg-surface shadow-card">
          <h2 className="border-b border-line px-5 py-3 text-caption font-semibold text-muted">첨부파일 {files.length}</h2>
          <ul className="divide-y divide-line">
            {files.map((f) => (
              <li key={f.path} className="flex items-center gap-3 px-5 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9375rem] font-semibold">{f.name}</span>
                  <span className="font-mono text-caption text-muted">{formatBytes(f.size)}</span>
                </span>
                <a
                  href={f.href}
                  target={f.open === "download" ? undefined : "_blank"}
                  rel="noopener"
                  className={buttonClass("secondary", "shrink-0", "sm")}
                >
                  {f.open === "download" ? "내려받기" : "열기"}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
