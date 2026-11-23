import { describe, expect, it } from "vitest";
import { isRegularStaff } from "./permissions";

describe("isRegularStaff (정국원 이상)", () => {
  it("수습국원만 제외", () => {
    expect(isRegularStaff({ role: "staff", status: "active", position: null })).toBe(true);
    expect(isRegularStaff({ role: "staff", status: "active", position: "정국원" })).toBe(true);
    expect(isRegularStaff({ role: "staff", status: "active", position: "수습국원" })).toBe(false);
    expect(isRegularStaff({ role: "super_admin", status: "active", position: "수습국원" })).toBe(true);
    expect(isRegularStaff({ role: "staff", status: "pending", position: null })).toBe(false);
    expect(isRegularStaff(null)).toBe(false);
  });
});
