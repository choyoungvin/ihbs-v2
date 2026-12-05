import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { isLocked, LOCK_MINUTES, nextFailure } from "./loginLimit";

describe("로그인 실패 제한", () => {
  const now = Date.parse("2026-12-05T10:00:00Z");
  it("max 번째 실패에서 15분 잠그고, 그 전에는 횟수만 센다", () => {
    expect(nextFailure(null, 5, now)).toEqual({ failed_count: 1, locked_until: null });
    expect(nextFailure({ failed_count: 3, locked_until: null }, 5, now)).toEqual({ failed_count: 4, locked_until: null });
    const locked = nextFailure({ failed_count: 4, locked_until: null }, 5, now);
    expect(locked.failed_count).toBe(0);
    expect(Date.parse(locked.locked_until!) - now).toBe(LOCK_MINUTES * 60_000);
  });
  it("잠금 중이면 막고, 시간이 지나면 풀리고 0부터 다시 센다", () => {
    const row = { failed_count: 0, locked_until: new Date(now + 60_000).toISOString() };
    expect(isLocked(row, now)).toBe(true);
    expect(isLocked(row, now + 61_000)).toBe(false);
    expect(nextFailure(row, 5, now + 61_000)).toEqual({ failed_count: 1, locked_until: null });
    expect(isLocked(null, now)).toBe(false);
  });
});
