export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header className="mb-5 pt-2">
      <h1 className="text-title font-bold">{title}</h1>
      {description && <p className="mt-1 text-caption text-muted">{description}</p>}
    </header>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-3 mt-8 flex items-center justify-between">
      <h2 className="text-body font-bold">{children}</h2>
      {action}
    </div>
  );
}
