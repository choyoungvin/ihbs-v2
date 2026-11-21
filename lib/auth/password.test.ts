import { describe, expect, it } from "vitest";
import { passwordChangeSchema } from "@/lib/validation/auth";
import { generateTempPassword } from "./tempPassword";

describe("generateTempPassword", () => {
  it("영문+숫자, 지정 길이, 헷갈리는 글자 없음, 매번 다름", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const pw = generateTempPassword("20231234");
      expect(pw).toHaveLength(10);
      expect(pw).toMatch(/[a-z]/i);
      expect(pw).toMatch(/\d/);
      expect(pw).not.toMatch(/[0O1lI]/);
      seen.add(pw);
    }
    expect(seen.size).toBe(200);
  });
});

describe("passwordChangeSchema", () => {
  const schema = passwordChangeSchema("20231234");
  const issues = (v: Record<string, string>) =>
    schema.safeParse(v).error?.issues.map((i) => String(i.path[0])) ?? [];

  it("정상 변경 통과", () => {
    expect(issues({ currentPassword: "oldpass12", newPassword: "newpass34", newPasswordConfirm: "newpass34" })).toEqual([]);
  });
  it("현재 비밀번호 누락", () => {
    expect(issues({ currentPassword: "", newPassword: "newpass34", newPasswordConfirm: "newpass34" })).toContain("currentPassword");
  });
  it("약한 비밀번호·학번 포함·현재와 동일·확인 불일치", () => {
    expect(issues({ currentPassword: "a", newPassword: "12345678", newPasswordConfirm: "12345678" })).toContain("newPassword");
    expect(issues({ currentPassword: "a", newPassword: "x20231234", newPasswordConfirm: "x20231234" })).toContain("newPassword");
    expect(issues({ currentPassword: "samepass1", newPassword: "samepass1", newPasswordConfirm: "samepass1" })).toContain("newPassword");
    expect(issues({ currentPassword: "a", newPassword: "newpass34", newPasswordConfirm: "newpass35" })).toEqual(["newPasswordConfirm"]);
  });
});

describe("profileSchema", () => {
  it("이름 필수·30자, 부서 선택·50자, 앞뒤 공백 제거", async () => {
    const { profileSchema } = await import("@/lib/validation/auth");
    expect(profileSchema.parse({ name: " 홍길동 ", department: " 아나운서부 " })).toEqual({ name: "홍길동", department: "아나운서부" });
    expect(profileSchema.parse({ name: "홍길동" }).department).toBe("");
    expect(profileSchema.safeParse({ name: "  ", department: "" }).success).toBe(false);
    expect(profileSchema.safeParse({ name: "가".repeat(31), department: "" }).success).toBe(false);
    expect(profileSchema.safeParse({ name: "홍길동", department: "가".repeat(51) }).success).toBe(false);
  });
});
