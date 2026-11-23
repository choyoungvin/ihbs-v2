import type { ReactNode } from "react";
import { EmptyState } from "@/components/common/States";

/** wrap: 제목·내용처럼 길 수 있는 칸만 줄바꿈 허용. 나머지(날짜·이름·상태 등)는 한 줄 유지 */
export type Column<T> = {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
  hideOnCard?: boolean;
  wrap?: boolean;
};

/** 데스크톱(lg 이상)은 표, 모바일은 카드 목록 */
export function ResponsiveTable<T extends { id: string }>({
  rows,
  columns,
  actions,
  empty = "등록된 항목이 없어요.",
  cardTitle,
  card,
}: {
  rows: T[];
  columns: Column<T>[];
  actions?: (row: T) => ReactNode;
  empty?: string;
  cardTitle: (row: T) => ReactNode;
  /** 모바일 카드 내용을 직접 그릴 때 (없으면 제목 + 항목 목록 + 버튼) */
  card?: (row: T) => ReactNode;
}) {
  if (rows.length === 0) return <EmptyState title={empty} />;
  return (
    <>
      <div className="hidden overflow-x-auto rounded-card bg-surface shadow-card lg:block">
        <table className="w-full text-left text-caption">
          <thead className="border-b border-line bg-background text-muted">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.header}
                  scope="col"
                  className={`whitespace-nowrap px-4 py-3 font-semibold ${c.className ?? ""}`}
                >
                  {c.header}
                </th>
              ))}
              {actions && (
                <th
                  scope="col"
                  className="w-px whitespace-nowrap px-4 py-3 text-right font-semibold"
                >
                  관리
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.id}
                className="border-b border-line last:border-0 align-middle"
              >
                {columns.map((c) => (
                  <td
                    key={c.header}
                    className={`px-4 py-3 ${c.wrap ? "min-w-48 wrap-anywhere" : "whitespace-nowrap"} ${c.className ?? ""}`}
                  >
                    {c.cell(r)}
                  </td>
                ))}
                {actions && (
                  <td className="w-px px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5 [&>form]:flex">
                      {actions(r)}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-4 lg:hidden">
        {rows.map((r) => (
          <li key={r.id} className="rounded-card bg-surface p-5 shadow-card">
            {card ? (
              card(r)
            ) : (
              <>
                <div className="text-body font-bold leading-snug">
                  {cardTitle(r)}
                </div>
                <dl className="mt-3 space-y-1.5 text-caption">
                  {columns
                    .filter((c) => !c.hideOnCard)
                    .map((c) => (
                      <div key={c.header} className="flex gap-2">
                        <dt className="w-20 shrink-0 text-muted">{c.header}</dt>
                        <dd className="min-w-0 flex-1 wrap-anywhere">
                          {c.cell(r)}
                        </dd>
                      </div>
                    ))}
                </dl>
                {/* 모바일 버튼: 두 칸씩 같은 너비·높이로 (form 으로 감싼 버튼도 같은 크기) */}
                {actions && (
                  <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4 [&>*]:w-full [&_a]:min-h-11 [&_a]:w-full [&_button]:min-h-11 [&_button]:w-full [&>form]:flex">
                    {actions(r)}
                  </div>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
