import { z } from "zod";

export const NOTICE_FILE_BUCKET = "notice-files";
export const MAX_NOTICE_FILES = 5;
export const MAX_NOTICE_FILE_BYTES = 20 * 1024 * 1024; // 버킷 설정(0009)과 같게

/** 확장자 → 저장할 MIME, 학생 화면에서 여는 방식 (image: 본문에 바로, view: 브라우저 새 탭, download: 원래 이름으로 내려받기) */
const TYPES = {
  jpg: { mime: "image/jpeg", open: "image" },
  jpeg: { mime: "image/jpeg", open: "image" },
  png: { mime: "image/png", open: "image" },
  gif: { mime: "image/gif", open: "image" },
  webp: { mime: "image/webp", open: "image" },
  pdf: { mime: "application/pdf", open: "view" },
  txt: { mime: "text/plain", open: "view" },
  docx: { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", open: "download" },
  xlsx: { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", open: "download" },
  xls: { mime: "application/vnd.ms-excel", open: "download" },
  pptx: { mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation", open: "download" },
  hwp: { mime: "application/x-hwp", open: "download" },
  hwpx: { mime: "application/vnd.hancom.hwpx", open: "download" },
  csv: { mime: "text/csv", open: "download" },
} as const;

export type NoticeFileExt = keyof typeof TYPES;
export type NoticeAttachment = { path: string; name: string; size: number };

export const NOTICE_FILE_PATTERN = /^[0-9a-f-]{36}\.(jpg|jpeg|png|gif|webp|pdf|docx|xlsx|xls|pptx|hwp|hwpx|txt|csv)$/;

export function noticeFileExt(name: string): NoticeFileExt | null {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  return ext in TYPES ? (ext as NoticeFileExt) : null;
}

export const noticeFileMime = (ext: NoticeFileExt) => TYPES[ext].mime;
export const noticeFileOpen = (path: string) => TYPES[noticeFileExt(path) ?? "csv"].open;

/** 브라우저 MIME 은 기기마다 제각각(한글·엑셀은 빈 값도 흔함)이라 확장자·용량만 보고, 저장 MIME 은 확장자로 고정한다 */
export function validateNoticeFile(file: { name: string; size: number }): string | null {
  if (!noticeFileExt(file.name)) return "이미지(jpg, png, gif, webp), PDF, 워드, 엑셀, 파워포인트, 한글, 텍스트 파일만 올릴 수 있어요.";
  if (file.size <= 0) return "빈 파일은 올릴 수 없어요.";
  if (file.size > MAX_NOTICE_FILE_BYTES) return "파일 하나당 20MB 이하만 올릴 수 있어요.";
  return null;
}

export const attachmentsSchema = z
  .array(z.object({ path: z.string().regex(NOTICE_FILE_PATTERN), name: z.string().trim().min(1).max(200), size: z.number().int().min(0) }))
  .max(MAX_NOTICE_FILES, `첨부파일은 ${MAX_NOTICE_FILES}개까지 올릴 수 있어요.`);

/** 폼의 숨은 칸(JSON 문자열) → 검증된 첨부 목록. 이상하면 null */
export function parseAttachments(raw: FormDataEntryValue | null): NoticeAttachment[] | null {
  try {
    const r = attachmentsSchema.safeParse(JSON.parse(typeof raw === "string" && raw ? raw : "[]"));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

export function formatBytes(n: number) {
  return n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))}KB` : `${(n / 1024 / 1024).toFixed(1)}MB`;
}
