import type { ReactNode } from "react";
import { Banner } from "@/components/common/Banner";
import { Eyebrow } from "@/components/common/PageHeader";
import { FLASH } from "@/lib/admin/messages";

export function AdminHeader({ title, description, action, msg, eyebrow }: { title: string; description?: ReactNode; action?: ReactNode; msg?: string | string[]; eyebrow?: string }) {
  const flash = typeof msg === "string" ? FLASH[msg] : undefined;
  return (
    <header className="mb-5 space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <h1 className={`text-title font-bold ${eyebrow ? "mt-1" : ""}`}>{title}</h1>
          {description && <p className="mt-1 text-caption text-muted">{description}</p>}
        </div>
        {action}
      </div>
      {flash && <Banner tone={flash.tone}>{flash.text}</Banner>}
    </header>
  );
}
