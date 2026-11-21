import { randomInt } from "node:crypto";
import { weakPasswordReason } from "@/lib/validation/auth";

// 헷갈리는 글자(0/O, 1/l/I) 제외
const LOWER = "abcdefghjkmnpqrstuvwxyz";
const CHARS = LOWER + LOWER.toUpperCase() + "23456789";

/** 최고관리자가 국원 비밀번호를 초기화할 때 쓰는 임시 비밀번호 (영문+숫자, 가입 규칙 통과) */
export function generateTempPassword(studentId: string, length = 10): string {
  for (;;) {
    const pw = Array.from({ length }, () => CHARS[randomInt(CHARS.length)]).join("");
    if (/[a-z]/i.test(pw) && /\d/.test(pw) && !weakPasswordReason(pw, studentId)) return pw;
  }
}
