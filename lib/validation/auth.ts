import { z } from "zod";

export const studentIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9]{6,10}$/, "학번은 숫자 6~10자리로 입력해 주세요.");

export const loginSchema = z.object({
  studentId: studentIdSchema,
  password: z.string().min(1).max(72),
});

/** 약한 비밀번호: 숫자만, 같은 문자 반복, 학번 포함/학번의 일부 */
export function weakPasswordReason(password: string, studentId: string): string | null {
  if (password.length < 8) return "비밀번호는 8자 이상이어야 합니다.";
  if (password.length > 72) return "비밀번호는 72자 이하로 입력해 주세요.";
  if (/^\d+$/.test(password)) return "숫자로만 된 비밀번호는 사용할 수 없습니다. 영문이나 기호를 섞어 주세요.";
  if (/^(.)\1+$/.test(password)) return "같은 문자만 반복된 비밀번호는 사용할 수 없습니다.";
  if (studentId && (password.includes(studentId) || studentId.includes(password)))
    return "학번이 들어간 비밀번호는 사용할 수 없습니다.";
  return null;
}

const nameField = z.string().trim().min(1, "이름을 입력해 주세요.").max(30, "이름은 30자 이하로 입력해 주세요.");
const departmentField = z.string().trim().max(50, "부서는 50자 이하로 입력해 주세요.").optional().default("");

/** 내 계정: 이름·부서 수정 (가입과 같은 규칙) */
export const profileSchema = z.object({ name: nameField, department: departmentField });

export const signupSchema = z
  .object({
    studentId: studentIdSchema,
    name: nameField,
    department: departmentField,
    password: z.string(),
    passwordConfirm: z.string(),
    agree: z.literal("on", { error: "개인정보 수집·이용에 동의해 주세요." }),
  })
  .superRefine((v, ctx) => {
    const reason = weakPasswordReason(v.password, v.studentId);
    if (reason) ctx.addIssue({ code: "custom", path: ["password"], message: reason });
    if (v.password !== v.passwordConfirm)
      ctx.addIssue({ code: "custom", path: ["passwordConfirm"], message: "비밀번호 확인이 일치하지 않습니다." });
  });

/** 내 비밀번호 변경: 새 비밀번호는 가입과 같은 규칙 + 현재 비밀번호와 달라야 한다 */
export function passwordChangeSchema(studentId: string) {
  return z
    .object({
      currentPassword: z.string().min(1, "현재 비밀번호를 입력해 주세요.").max(72),
      newPassword: z.string(),
      newPasswordConfirm: z.string(),
    })
    .superRefine((v, ctx) => {
      const reason = weakPasswordReason(v.newPassword, studentId);
      if (reason) ctx.addIssue({ code: "custom", path: ["newPassword"], message: reason });
      else if (v.newPassword === v.currentPassword)
        ctx.addIssue({ code: "custom", path: ["newPassword"], message: "현재 비밀번호와 다른 비밀번호를 입력해 주세요." });
      if (v.newPassword !== v.newPasswordConfirm)
        ctx.addIssue({ code: "custom", path: ["newPasswordConfirm"], message: "새 비밀번호 확인이 일치하지 않습니다." });
    });
}
