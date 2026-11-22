/** 영문 라벨: 고정폭·남색·작게 (예: NOTICE, PLAYLIST) */
export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-brand">{children}</span>;
}

export function PageHeader({ title, description, eyebrow }: { title: string; description?: string; eyebrow?: string }) {
  return (
    <header className="mb-6 pt-2">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h1 className={`text-title font-bold ${eyebrow ? "mt-1" : ""}`}>{title}</h1>
      {description && <p className="mt-1 text-caption text-muted">{description}</p>}
    </header>
  );
}

export function SectionTitle({ children, action, eyebrow }: { children: React.ReactNode; action?: React.ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-3 mt-9 flex items-center justify-between">
      <h2 className="flex items-baseline gap-2 text-body font-bold">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        {children}
      </h2>
      {action}
    </div>
  );
}
