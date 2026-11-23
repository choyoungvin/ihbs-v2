export const PAGE_SIZE = 10;
export const PAGE_BLOCK = 10; // 번호 버튼은 10개씩 (1~10, 11~20 …)

export type Paged<T> = { rows: T[]; page: number; totalPages: number };

/** ?page= 값 → 1 이상의 정수 (이상한 값은 1) */
export function parsePage(v: string | string[] | undefined): number {
  const n = Number(typeof v === "string" ? v : "1");
  return Number.isInteger(n) && n >= 1 && n <= 100000 ? n : 1;
}

export const countPages = (count: number, size = PAGE_SIZE) => Math.max(1, Math.ceil(count / size));

/** 이미 다 불러온 배열을 페이지로 자르기 (편성표·미리보기용) */
export function pageOf<T>(all: T[], page: number, size = PAGE_SIZE): Paged<T> {
  return { rows: all.slice((page - 1) * size, page * size), page, totalPages: countPages(all.length, size) };
}

/** 현재 페이지가 속한 10개 묶음의 첫·끝 번호 */
export function pageWindow(page: number, totalPages: number): { start: number; end: number } {
  const start = Math.floor((Math.min(page, totalPages) - 1) / PAGE_BLOCK) * PAGE_BLOCK + 1;
  return { start, end: Math.min(start + PAGE_BLOCK - 1, totalPages) };
}
