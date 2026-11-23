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

  const rendered = script.file_type ? await renderVisibleScriptFile(id) : null;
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

      {script.file_type && (
        <Card className="space-y-3 text-center">
          {!rendered && (
            <p className="text-body text-muted">
              {script.file_type === "pdf" ? "이 PDF는 글자를 읽을 수 없어 원본으로 열어야 해요." : "파일을 웹에서 표시하지 못했어요. 내려받아 확인해 주세요."}
            </p>
          )}
          {script.file_type === "pdf" ? (
            <a href={fileUrl} target="_blank" rel="noopener noreferrer" className={buttonClass(rendered ? "secondary" : "primary", "w-full")}>
              원본 PDF 열기
            </a>
          ) : (
            <a href={`${fileUrl}?download=1`} className={buttonClass(rendered ? "secondary" : "primary", "w-full")}>
              원본 파일 내려받기
            </a>
          )}
        </Card>
      )}

      {!script.script_content && !script.file_type && <Card className="text-center text-muted">대본 내용이 없어요.</Card>}
    </article>
  );
}
