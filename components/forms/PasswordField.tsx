"use client";

import { useState, type InputHTMLAttributes } from "react";
import { EyeIcon, EyeOffIcon } from "@/components/common/Icons";
import { describedBy, inputClass, Wrapper, type Common } from "./Field";

/** 비밀번호 칸 + 오른쪽 눈 버튼(누르면 입력한 비밀번호 보기/가리기) */
export function PasswordField({ label, name, error, hint, optional, ...props }: Common & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [shown, setShown] = useState(false);
  return (
    <Wrapper {...{ label, name, error, hint, optional }}>
      <div className="relative">
        <input
          id={name}
          name={name}
          type={shown ? "text" : "password"}
          aria-invalid={!!error}
          aria-describedby={describedBy(name, error, hint)}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className={`${inputClass} pr-12`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShown((v) => !v)}
          aria-label={shown ? "비밀번호 가리기" : "비밀번호 보기"}
          aria-pressed={shown}
          className="touch-target absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-control text-muted hover:text-text"
        >
          {shown ? <EyeOffIcon className="size-5" /> : <EyeIcon className="size-5" />}
        </button>
      </div>
    </Wrapper>
  );
}
