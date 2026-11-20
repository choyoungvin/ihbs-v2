import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass } from "@/components/common/Button";
import { Card } from "@/components/common/Card";
import { getVisibleScript, renderVisibleScriptFile } from "@/lib/scripts/publicScripts";
import { formatKstDate } from "@/lib/time/kst";

export const metadata: Metadata = { title: "방송 대본" };
export const dynamic = "force-dynamic";

export default async function ScriptDetailPage({ params }: PageProps<"/scripts/[id]">) {
  const { id } = await params;
  const script = await getVisibleScript(id);
  if (!script) notFound();

  const rendered = script.file_type === "docx" || script.file_type === "txt" ? await renderVisibleScriptFile(id) : null;
  const fileUrl = `/api/scripts/${script.id}/file`;

  return (
    <article className="space-y-4">
      <Link href="/scripts" className="inline-flex min-h-11 items-center text-caption font-semibold text-brand">
        ← 대본 목록
      </Link>
      <header>
        <p className="text-caption font-semibold text-muted">
          {script.broadcast_date && formatKstDate(script.broadcast_date)} · {script.broadcast_title}
        </p>
        <h1 className="mt-1 text-title font-bold">{script.title}</h1>
        <p className="text-caption text-muted">{[script.corner_name, script.writer && `작성 ${script.writer}`].filter(Boolean).join(" · ")}</p>
      </header>

      {script.script_content && (
        <Card>
          <p className="whitespace-pre-wrap break-words text-body leading-relaxed">{script.script_content}</p>
        </Card>
      )}

      {script.file_type === "pdf" && (
        <div className="space-y-3">
          <iframe src={fileUrl} title={`${script.title} PDF`} className="h-[70dvh] w-full rounded-card border border-line bg-surface" />
          <a href={fileUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "w-full")}>
            PDF 새 창에서 열기
          </a>
        </div>
      )}

      {rendered?.kind === "html" && (
        <Card>
          {/* 서버에서 mammoth 변환 후 sanitize-html 로 스크립트/이벤트/javascript: 링크를 제거한 HTML */}
          <div className="script-html space-y-3 break-words text-body leading-relaxed" dangerouslySetInnerHTML={{ __html: rendered.html }} />
        </Card>
      )}
      {rendered?.kind === "text" && (
        <Card>
          <p className="whitespace-pre-wrap break-words text-body leading-relaxed">{rendered.text}</p>
        </Card>
      )}

      {script.file_type && (script.file_type === "hwp" || script.file_type === "hwpx" || ((script.file_type === "docx" || script.file_type === "txt") && !rendered)) && (
        <Card className="space-y-3 text-center">
          <p className="text-body text-muted">
            {script.file_type === "hwp" || script.file_type === "hwpx" ? "한글 파일은 웹에서 바로 볼 수 없어요. 내려받아 확인해 주세요." : "파일을 웹에서 표시하지 못했어요. 내려받아 확인해 주세요."}
          </p>
          <a href={`${fileUrl}?download=1`} className={buttonClass("primary", "w-full")}>
            대본 파일 다운로드
          </a>
        </Card>
      )}

      {!script.script_content && !script.file_type && <Card className="text-center text-muted">대본 내용이 없어요.</Card>}
    </article>
  );
}
