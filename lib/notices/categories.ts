/** 공지사항 분류: 고정 목록에서 고른다. 예전에 직접 적은 값은 기본 색으로 그대로 보여 준다 */
export const NOTICE_CATEGORIES = ["안내", "모집", "이벤트", "홍보"] as const;

const TONE: Record<string, string> = {
  안내: "bg-brand-soft text-brand",
  모집: "bg-success/12 text-success",
  이벤트: "bg-onair/10 text-onair",
  홍보: "bg-warning/12 text-warning",
};

/** 분류 배지 색 (글자색 + 연한 배경) */
export const categoryTone = (c: string) => TONE[c] ?? "bg-background text-muted";
