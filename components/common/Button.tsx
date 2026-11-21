import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";

type Size = "md" | "sm";

const base =
  "touch-target inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50";
const sizes: Record<Size, string> = {
  md: "min-h-12 px-4 text-body",
  sm: "min-h-9 px-3 text-caption", // 관리자 목록의 수정·삭제 등
};
const variants: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  secondary: "bg-brand-soft text-brand hover:brightness-95",
  danger: "bg-danger-soft text-danger hover:brightness-95",
  ghost: "bg-transparent text-muted hover:bg-background",
};

export function buttonClass(variant: Variant = "primary", className = "", size: Size = "md") {
  return `${base} ${sizes[size]} ${variants[variant]} ${className}`;
}

export function Button({
  variant = "primary",
  className = "",
  size,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={buttonClass(variant, className, size)} {...props} />;
}

export function LinkButton({
  variant = "primary",
  className = "",
  size,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, className, size)} {...props} />;
}
