import { describe, expect, it } from "vitest";
import { isSessionExpired, SESSION_MAX_AGE_MS } from "./sessionAge";

describe("isSessionExpired", () => {
  const now = Date.parse("2026-11-22T12:00:00Z");
  it("7일 이내는 유지, 넘으면 만료", () => {
    expect(isSessionExpired("2026-11-22T11:00:00Z", now)).toBe(false);
    expect(isSessionExpired(new Date(now - SESSION_MAX_AGE_MS + 1000).toISOString(), now)).toBe(false);
    expect(isSessionExpired(new Date(now - SESSION_MAX_AGE_MS - 1000).toISOString(), now)).toBe(true);
  });
  it("값이 없거나 이상하면 만료로 본다", () => {
    expect(isSessionExpired(undefined, now)).toBe(true);
    expect(isSessionExpired(null, now)).toBe(true);
    expect(isSessionExpired("not-a-date", now)).toBe(true);
  });
});
