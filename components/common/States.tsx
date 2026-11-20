import type { ReactNode } from "react";

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="rounded-card border border-dashed border-line bg-surface px-5 py-10 text-center">
      <p className="text-body font-semibold">{title}</p>
      {description && <p className="mt-1 text-caption text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = "정보를 불러오지 못했어요", description = "잠시 후 다시 시도해 주세요.", action }: { title?: string; description?: string; action?: ReactNode }) {
  return (
    <div role="alert" className="rounded-card bg-danger-soft px-5 py-8 text-center">
      <p className="text-body font-semibold text-danger">{title}</p>
      <p className="mt-1 text-caption text-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-control bg-line/70 ${className}`} />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="불러오는 중">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-36 w-full rounded-card" />
      <Skeleton className="h-20 w-full rounded-card" />
      <Skeleton className="h-20 w-full rounded-card" />
    </div>
  );
}
