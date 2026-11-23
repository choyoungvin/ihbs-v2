"use client";

import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/client";
import {
  MAX_NOTICE_FILES,
  NOTICE_FILE_BUCKET,
  formatBytes,
  noticeFileExt,
  noticeFileMime,
  validateNoticeFile,
  type NoticeAttachment,
} from "@/lib/notices/attachments";

/** 파일 선택 칸: 점선 테두리 버튼 (기본 '파일 선택 / 선택된 파일 없음' 대신) */
export const pickerClass =
  "flex min-h-11 cursor-pointer items-center justify-center rounded-control border border-dashed border-brand/50 bg-surface text-caption font-semibold text-brand transition hover:bg-brand-soft peer-focus-visible:ring-2 peer-focus-visible:ring-brand";

/** 공지 첨부파일: 비공개 버킷에 바로 올리고(무작위 이름), 목록은 숨은 칸(JSON)으로 저장 시 함께 보낸다 */
export function NoticeAttachmentsUpload({ initial }: { initial: NoticeAttachment[] }) {
  const [files, setFiles] = useState(initial);
  const [status, setStatus] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!picked.length) return;
    if (files.length + picked.length > MAX_NOTICE_FILES) return setStatus({ tone: "error", text: `첨부파일은 ${MAX_NOTICE_FILES}개까지 올릴 수 있어요.` });
    for (const f of picked) {
      const problem = validateNoticeFile(f);
      if (problem) return setStatus({ tone: "error", text: `${f.name}: ${problem}` });
    }
    const supabase = createBrowserSupabase();
    if (!supabase) return setStatus({ tone: "error", text: "미리보기 모드에서는 파일을 올릴 수 없어요." });
    setBusy(true);
    setStatus({ tone: "info", text: "업로드 중…" });
    const added: NoticeAttachment[] = [];
    for (const f of picked) {
      const ext = noticeFileExt(f.name)!;
      const path = `${crypto.randomUUID()}.${ext}`;
      const mime = noticeFileMime(ext);
      // File 을 그대로 넘기면 브라우저가 준 형식(한글·엑셀은 빈 값일 때가 있음)이 가서 버킷에서 거절된다 → 형식을 고정한 Blob 으로
      const { error } = await supabase.storage.from(NOTICE_FILE_BUCKET).upload(path, f.slice(0, f.size, mime), { contentType: mime, upsert: false });
      if (error) {
        console.error("[notices] upload failed", error.message);
        setFiles((prev) => [...prev, ...added]);
        setBusy(false);
        return setStatus({ tone: "error", text: `${f.name}: 업로드하지 못했어요. 형식과 용량(20MB 이하)을 확인해 주세요.` });
      }
      added.push({ path, name: f.name.normalize("NFC").slice(0, 200), size: f.size });
    }
    setFiles((prev) => [...prev, ...added]);
    setBusy(false);
    setStatus({ tone: "info", text: "업로드 완료! 아래 저장 버튼을 눌러야 반영돼요." });
  }

  return (
    <div className="space-y-2">
      <label htmlFor="notice-files" className="block text-caption font-semibold">
        첨부파일 <span className="font-normal text-muted">(선택 · 이미지, PDF, 워드, 엑셀, 한글 등 · 파일당 20MB, 최대 {MAX_NOTICE_FILES}개)</span>
      </label>
      {/* accept 를 쓰면 한컴오피스 없는 기기에서 .hwp 가 막혀서 고른 뒤 검사한다 */}
      <input id="notice-files" type="file" multiple onChange={onChange} disabled={busy || files.length >= MAX_NOTICE_FILES} className="peer sr-only" />
      {files.length < MAX_NOTICE_FILES && (
        <label htmlFor="notice-files" className={pickerClass}>
          {busy ? "업로드 중…" : files.length ? `+ 파일 더 추가 (${files.length}/${MAX_NOTICE_FILES})` : "+ 파일 선택"}
        </label>
      )}
      <input type="hidden" name="attachments" value={JSON.stringify(files)} />
      {initial.length > 0 && <input type="hidden" name="had_attachments" value="1" />}
      {files.length > 0 && (
        // 들어가 있는 파일은 남색 카드로 확실히 구분 (대본 파일 카드와 같은 모양)
        <div className="rounded-control bg-brand-soft p-1.5 ring-1 ring-brand/40">
          <p className="px-1.5 pb-1.5 pt-0.5 text-caption font-semibold text-success">✓ 첨부된 파일 {files.length}개</p>
          <ul className="space-y-1">
            {files.map((f) => (
              <li key={f.path} className="flex items-center gap-2.5 rounded-control bg-surface px-2 py-1.5 ring-1 ring-line">
                <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand text-[9px] font-bold uppercase text-white">
                  {f.name.split(".").pop()?.slice(0, 4)}
                </span>
                <span className="min-w-0 flex-1 text-caption leading-tight">
                  <span className="block truncate font-semibold">{f.name}</span>
                  <span className="text-[11px] tabular-nums text-muted">{formatBytes(f.size)}</span>
                </span>
                <button
                  type="button"
                  aria-label={`${f.name} 빼기`}
                  className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold text-danger ring-1 ring-line"
                  onClick={() => setFiles((prev) => prev.filter((x) => x.path !== f.path))}
                >
                  빼기
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {status && <p className={`text-caption ${status.tone === "error" ? "text-danger" : "text-muted"}`} role={status.tone === "error" ? "alert" : "status"}>{status.text}</p>}
      <p className="text-caption text-muted">이미지는 공지 본문 아래에 바로 보이고, PDF는 브라우저에서 열려요. 엑셀·한글·워드는 원래 파일 이름으로 내려받아져요.</p>
    </div>
  );
}
