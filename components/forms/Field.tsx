import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

export const inputClass =
  "block w-full min-h-12 rounded-control border border-line bg-surface px-4 text-body text-text placeholder:text-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-background";

export type Common = { label: string; name: string; error?: string; hint?: ReactNode; optional?: boolean };

export function Wrapper({ label, name, error, hint, optional, children }: Common & { children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={name} className="block text-caption font-semibold text-text">
        {label}
        {optional && <span className="ml-1 font-normal text-muted">(선택)</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${name}-hint`} className="text-caption text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} className="text-caption text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function describedBy(name: string, error?: string, hint?: ReactNode) {
  return error ? `${name}-error` : hint ? `${name}-hint` : undefined;
}

export function TextField({ label, name, error, hint, optional, ...props }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const input = (extra = "") => (
    <input id={name} name={name} aria-invalid={!!error} aria-describedby={describedBy(name, error, hint)} className={`${inputClass} ${extra}`} {...props} />
  );
  // iOS 사파리 날짜·시간 칸은 width:100% 를 무시하고 넘치고 min-height 도 안 먹는다 → flex 로 너비를, h-12 로 높이를 강제
  const picker = props.type === "date" || props.type === "time";
  return (
    <Wrapper {...{ label, name, error, hint, optional }}>
      {picker ? <div className="flex w-full">{input("h-12 w-0 min-w-0 flex-1")}</div> : input()}
    </Wrapper>
  );
}

export function TextAreaField({ label, name, error, hint, optional, ...props }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Wrapper {...{ label, name, error, hint, optional }}>
      <textarea
        id={name}
        name={name}
        aria-invalid={!!error}
        aria-describedby={describedBy(name, error, hint)}
        className={`${inputClass} min-h-32 py-3`}
        {...props}
      />
    </Wrapper>
  );
}

export function SelectField({
  label,
  name,
  error,
  hint,
  optional,
  children,
  ...props
}: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Wrapper {...{ label, name, error, hint, optional }}>
      <select id={name} name={name} aria-invalid={!!error} aria-describedby={describedBy(name, error, hint)} className={inputClass} {...props}>
        {children}
      </select>
    </Wrapper>
  );
}

export function CheckboxField({ label, name, error, ...props }: { label: ReactNode; name: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={name} className="touch-target flex min-h-12 cursor-pointer items-center gap-3 text-body">
        <input id={name} name={name} type="checkbox" className="size-5 accent-brand" aria-invalid={!!error} {...props} />
        <span>{label}</span>
      </label>
      {error && (
        <p className="text-caption text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
