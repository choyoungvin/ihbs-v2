import type { ReactNode } from "react";

type Tone = "info" | "warning" | "danger" | "success";
const tones: Record<Tone, string> = {
  info: "bg-brand-soft text-brand",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  success: "bg-success-soft text-success",
};

export function Banner({ tone = "info", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={`rounded-control px-4 py-3 text-caption font-medium ${tones[tone]}`}>
      {children}
    </div>
  );
}
