import Link from "next/link";

export function StatusFilter({ base, current, labels }: { base: string; current?: string; labels: Record<string, string> }) {
  const items = [["", "전체"], ...Object.entries(labels)];
  return (
    <nav aria-label="상태 필터" className="mb-4">
      <ul className="flex flex-wrap gap-2">
        {items.map(([value, label]) => {
          const active = (current ?? "") === value;
          return (
            <li key={value} className="shrink-0">
              <Link
                href={value ? `${base}?status=${value}` : base}
                aria-current={active ? "page" : undefined}
                className={`touch-target inline-flex min-h-9 items-center rounded-full px-3.5 text-caption font-semibold ${active ? "bg-text text-white" : "bg-surface text-muted"}`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
