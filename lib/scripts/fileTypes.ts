import type { ScriptFileType } from "@/types/database";

export const MAX_SCRIPT_FILE_BYTES = 20 * 1024 * 1024; // 버킷 설정(0009)과 같게

/**
 * 확장자별 허용 MIME. 한글(hwp/hwpx)은 기기·한컴 설치 여부에 따라 브라우저가 주는 MIME 이 제각각이라
 * (null = 확장자만 확인) 검사하지 않는다. 저장할 때는 uploadMime 으로 고정해 버킷 화이트리스트가 다시 확인한다.
 */
export const SCRIPT_FILE_TYPES: Record<ScriptFileType, { mimes: string[] | null; uploadMime: string }> = {
  pdf: { mimes: ["application/pdf"], uploadMime: "application/pdf" },
  docx: {
    mimes: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
    uploadMime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  },
  hwp: {
    mimes: null,
    uploadMime: "application/x-hwp",
  },
  hwpx: {
    mimes: null,
    uploadMime: "application/vnd.hancom.hwpx",
  },
  txt: { mimes: ["text/plain"], uploadMime: "text/plain" },
};

export const STORED_FILE_PATTERN = /^[0-9a-f-]{36}\.(pdf|docx|hwp|hwpx|txt)$/;

export function extensionOf(fileName: string): ScriptFileType | null {
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  return ext in SCRIPT_FILE_TYPES ? (ext as ScriptFileType) : null;
}

/** 파일 검사: 확장자 + MIME + 용량. 문제 있으면 사용자용 한국어 메시지 */
export function validateScriptFile(file: { name: string; type: string; size: number }): string | null {
  const ext = extensionOf(file.name);
  if (!ext) return "PDF, 워드(docx), 한글(hwp, hwpx), 텍스트(txt) 파일만 올릴 수 있어요.";
  const mimes = SCRIPT_FILE_TYPES[ext].mimes;
  if (mimes && !mimes.includes(file.type)) return "파일 형식이 확장자와 맞지 않아요. 파일을 다시 저장해서 올려 주세요.";
  if (file.size <= 0) return "빈 파일은 올릴 수 없어요.";
  if (file.size > MAX_SCRIPT_FILE_BYTES) return "파일 용량은 20MB 이하만 올릴 수 있어요.";
  return null;
}

/**
 * signed URL 에 내려받기 파일 이름을 붙인다.
 * supabase-js 의 download 옵션은 이름을 두 번 인코딩해서 한글이 %E1%84… 로 저장되므로 직접 한 번만 넣는다.
 * NFC: 맥에서 올린 한글 파일 이름(자모 분리)을 보통 한글로 합친다.
 */
export function withDownloadName(signedUrl: string, fileName: string | null): string {
  const url = new URL(signedUrl);
  url.searchParams.set("download", fileName?.normalize("NFC") ?? "");
  return url.toString();
}
