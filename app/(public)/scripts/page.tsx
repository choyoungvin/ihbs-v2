import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/admin/Pagination";
import { ChevronRightIcon } from "@/components/common/Icons";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/States";
import { parsePage } from "@/lib/admin/pagination";
import { listVisibleScriptsPage } from "@/lib/scripts/publicScripts";
import { formatKstDate, getKstDateString } from "@/lib/time/kst";

export const metadata: Metadata = { title: "방송 대본" };
export const dynamic = "force-dynamic";

const FILE_LABEL = { pdf: "PDF", docx: "워드", hwp: "한글", hwpx: "한글", txt: "텍스트" } as const;

export default async function ScriptsPage({ searchParams }: PageProps<"/scripts">) {
  const page = parsePage((await searchParams).page);
  const today = getKstDateString();
  const { rows: scripts, totalPages } = await listVisibleScriptsPage(page);
  return (
    <div>
      <PageHeader eyebrow="Scripts" title="방송 대본" description="방송이 끝난 뒤 공개된 대본을 볼 수 있어요." />
      {scripts.length === 0 ? (
        <EmptyState title="공개된 대본이 없어요" description="방송이 끝나면 대본이 자동으로 올라와요." />
      ) : (
        <ul className="space-y-3">
          {scripts.map((s) => {
            const isToday = s.broadcast_date === today;
            return (
              <li key={s.id}>
                <Link
                  href={`/scripts/${s.id}`}
                  className={`touch-target flex items-center gap-3 rounded-card bg-surface p-4 shadow-card active:scale-[0.99] active:bg-brand-soft ${isToday ? "ring-2 ring-brand" : ""}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-caption font-semibold text-muted">
                      {isToday && <span className="rounded-full bg-brand px-2 py-0.5 font-bold text-white">오늘</span>}
                      {s.broadcast_date && formatKstDate(s.broadcast_date)}
                    </span>
                    <span className="mt-0.5 block truncate text-body font-bold">{s.title}</span>
                    <span className="block text-caption text-muted">
                      {[s.writer && `작성 ${s.writer}`, s.file_type && FILE_LABEL[s.file_type]].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <ChevronRightIcon className="shrink-0 text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <Pagination base="/scripts" page={page} totalPages={totalPages} />
    </div>
  );
}
