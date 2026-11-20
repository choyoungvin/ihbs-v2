import Link from "next/link";

export function StatusFilter({ base, current, labels }: { base: string; current?: string; labels: Record<string, string> }) {
  const items = [["", "전체"], ...Object.entries(labels)];
  return (
    <nav aria-label="상태 필터" className="-mx-5 mb-4 overflow-x-auto px-5 lg:mx-0 lg:px-0">
      <ul className="flex gap-2">
        {items.map(([value, label]) => {
          const active = (current ?? "") === value;
          return (
            <li key={value} className="shrink-0">
              <Link
                href={value ? `${base}?status=${value}` : base}
                aria-current={active ? "page" : undefined}
                className={`touch-target inline-flex min-h-10 items-center rounded-full px-4 text-caption font-semibold ${active ? "bg-text text-white" : "bg-surface text-muted"}`}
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
