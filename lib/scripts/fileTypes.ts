import type { ScriptFileType } from "@/types/database";

export const MAX_SCRIPT_FILE_BYTES = 10 * 1024 * 1024;

/** 확장자별 허용 MIME (브라우저가 hwp 등을 빈 값/octet-stream 으로 주는 경우 허용) */
export const SCRIPT_FILE_TYPES: Record<ScriptFileType, { mimes: string[]; uploadMime: string }> = {
  pdf: { mimes: ["application/pdf"], uploadMime: "application/pdf" },
  docx: {
    mimes: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
    uploadMime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  },
  hwp: {
    mimes: ["application/x-hwp", "application/haansofthwp", "application/vnd.hancom.hwp", "application/octet-stream", ""],
    uploadMime: "application/x-hwp",
  },
  hwpx: {
    mimes: ["application/vnd.hancom.hwpx", "application/haansofthwpx", "application/hwp+zip", "application/octet-stream", "application/zip", ""],
    uploadMime: "application/vnd.hancom.hwpx",
  },
  txt: { mimes: ["text/plain"], uploadMime: "text/plain" },
};

export const SCRIPT_FILE_ACCEPT = ".pdf,.docx,.hwp,.hwpx,.txt";
export const STORED_FILE_PATTERN = /^[0-9a-f-]{36}\.(pdf|docx|hwp|hwpx|txt)$/;

export function extensionOf(fileName: string): ScriptFileType | null {
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  return ext in SCRIPT_FILE_TYPES ? (ext as ScriptFileType) : null;
}

/** 파일 검사: 확장자 + MIME + 용량. 문제 있으면 사용자용 한국어 메시지 */
export function validateScriptFile(file: { name: string; type: string; size: number }): string | null {
  const ext = extensionOf(file.name);
  if (!ext) return "PDF, 워드(docx), 한글(hwp, hwpx), 텍스트(txt) 파일만 올릴 수 있어요.";
  if (!SCRIPT_FILE_TYPES[ext].mimes.includes(file.type)) return "파일 형식이 확장자와 맞지 않아요. 파일을 다시 저장해서 올려 주세요.";
  if (file.size <= 0) return "빈 파일은 올릴 수 없어요.";
  if (file.size > MAX_SCRIPT_FILE_BYTES) return "파일 용량은 10MB 이하만 올릴 수 있어요.";
  return null;
}
