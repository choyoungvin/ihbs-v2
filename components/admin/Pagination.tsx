import Link from "next/link";
import { pageWindow } from "@/lib/admin/pagination";

/** 번호로 넘기는 페이지 이동 (10개씩 묶음, ‹ › 로 이전/다음). 필터(params)는 유지한다 */
/** param: 한 화면에 목록이 둘이면 서로 다른 이름(예: logPage)으로 페이지를 따로 넘긴다 */
export function Pagination({ base, page, totalPages, params = {}, param = "page" }: { base: string; page: number; totalPages: number; params?: Record<string, string | undefined>; param?: string }) {
  if (totalPages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
    if (p > 1) q.set(param, String(p));
    const s = q.toString();
    return s ? `${base}?${s}` : base;
  };
  const { start, end } = pageWindow(page, totalPages);
  const cls = "touch-target inline-flex min-h-9 min-w-9 items-center justify-center rounded-control px-2 text-caption font-semibold";
  const arrow = (to: number, label: string, text: string) =>
    to < 1 || to > totalPages ? (
      <span className={`${cls} text-muted/40`} aria-hidden>
        {text}
      </span>
    ) : (
      <Link href={href(to)} aria-label={label} className={`${cls} bg-surface text-muted hover:text-brand`}>
        {text}
      </Link>
    );
  return (
    <nav aria-label="페이지" className="mt-4 flex flex-wrap items-center justify-center gap-1">
      {arrow(page - 1, "이전 페이지", "‹")}
      {Array.from({ length: end - start + 1 }, (_, i) => start + i).map((p) => (
        <Link
          key={p}
          href={href(p)}
          aria-current={p === page ? "page" : undefined}
          className={`${cls} ${p === page ? "bg-brand text-white" : "bg-surface text-muted hover:text-brand"}`}
        >
          {p}
        </Link>
      ))}
      {arrow(page + 1, "다음 페이지", "›")}
    </nav>
  );
}
