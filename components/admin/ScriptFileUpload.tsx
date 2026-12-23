"use client";

import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { SCRIPT_FILE_TYPES, extensionOf, validateScriptFile } from "@/lib/scripts/fileTypes";
import { pickerClass } from "./NoticeAttachmentsUpload";
import { FileTextIcon } from "@/components/common/Icons";

/**
 * 대본 파일을 비공개 버킷에 직접 업로드 (Vercel 요청 크기 제한 회피).
 * 저장 이름은 무작위 uuid.확장자, 원본 파일명은 file_name 으로만 DB에 저장된다.
 * 크기·MIME·파일명 규칙은 Storage 버킷 설정과 정책이 서버에서 다시 강제한다.
 */
export function ScriptFileUpload({ initialPath, initialName, error, canRemove }: { canRemove: boolean; initialPath?: string | null; initialName?: string | null; error?: string }) {
  const [path, setPath] = useState(initialPath ?? "");
  const [name, setName] = useState(initialName ?? "");
  const [status, setStatus] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const problem = validateScriptFile(file);
    if (problem) return setStatus({ tone: "error", text: problem });
    const supabase = createBrowserSupabase();
    if (!supabase) return setStatus({ tone: "error", text: "미리보기 모드에서는 파일을 올릴 수 없어요." });
    const ext = extensionOf(file.name)!;
    const storedName = `${crypto.randomUUID()}.${ext}`;
    setBusy(true);
    setStatus({ tone: "info", text: "업로드 중…" });
    const mime = SCRIPT_FILE_TYPES[ext].uploadMime;
    // File 을 그대로 넘기면 Supabase 가 contentType 을 무시하고 브라우저가 준 형식(한글은 빈 값)을 보내 버킷에서 거절된다
    // → 같은 내용을 정해진 형식의 Blob 으로 다시 감싸서 보낸다
    const { error: upErr } = await supabase.storage.from("scripts").upload(storedName, file.slice(0, file.size, mime), {
      contentType: mime,
      upsert: false,
    });
    if (upErr) console.error("[scripts] upload failed", upErr.message);
    setBusy(false);
    if (upErr) return setStatus({ tone: "error", text: "업로드하지 못했어요. 파일 형식과 용량(20MB 이하)을 확인해 주세요." });
    setPath(storedName);
    setName(file.name.slice(0, 200));
    setStatus({ tone: "info", text: "업로드 완료! 아래 '저장'을 눌러야 반영돼요." });
  }

  return (
    <div className="space-y-2">
      <label htmlFor="script-file" className="block text-caption font-semibold">
        대본 파일 <span className="font-normal text-muted">(선택 · PDF, 워드, 한글, 텍스트 · 20MB 이하)</span>
      </label>
      {/* accept 로 확장자를 제한하면 한컴오피스가 없는 Mac·아이폰에서 .hwp 가 회색으로 막혀 선택이 안 된다 → 고른 뒤 검사 */}
      {/* 파일이 들어가 있으면 선택 칸은 숨기고 파일 카드만 크게 보여 준다 ('바꾸기'가 같은 선택 칸을 연다) */}
      <input id="script-file" type="file" onChange={onChange} disabled={busy} className="peer sr-only" />
      {!path && (
        <label htmlFor="script-file" className={pickerClass}>
          {busy ? "업로드 중…" : "+ 파일 선택"}
        </label>
      )}
      <input type="hidden" name="file_path" value={path} />
      <input type="hidden" name="file_name" value={name} />
      {path && (
        <div className="space-y-2 rounded-control bg-brand-soft p-2.5 ring-1 ring-brand/40">
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="flex size-9 shrink-0 flex-col items-center justify-center rounded-md bg-brand text-white">
              <FileTextIcon width={15} height={15} />
              <span className="mt-0.5 text-[9px] font-bold uppercase leading-none">{(name || path).split(".").pop()}</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-caption font-semibold leading-snug wrap-anywhere">{name || path}</span>
              <span className="whitespace-nowrap text-caption font-semibold text-success">✓ 파일 1개 첨부됨</span>
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label htmlFor="script-file" className="flex min-h-9 cursor-pointer items-center justify-center rounded-control bg-surface text-caption font-semibold text-brand ring-1 ring-line">
              다른 파일로 바꾸기
            </label>
            {canRemove && <button type="button" className="min-h-9 rounded-control bg-surface text-caption font-semibold text-danger ring-1 ring-line" onClick={() => { setPath(""); setName(""); setStatus(null); }}>
              파일 빼기
            </button>}
          </div>
        </div>
      )}
      {status && <p className={`text-caption ${status.tone === "error" ? "text-danger" : "text-muted"}`} role={status.tone === "error" ? "alert" : "status"}>{status.text}</p>}
      {error && <p className="text-caption text-danger" role="alert">{error}</p>}
      <p className="text-caption text-muted">한글·PDF는 학생 화면에 글자(본문)만 보여 주고, 원본은 내려받기로 제공돼요. 표·그림이 중요하면 워드로 올려 주세요.</p>
    </div>
  );
}
