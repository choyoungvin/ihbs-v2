import { describe, expect, it } from "vitest";
import { addDays, dayOfWeekOf, formatDuration, formatKstDate, formatKstDateEn, getKstNow, kstToEpochMs, timeToMinutes, weekdayDatesOf } from "./kst";

const at = (iso: string) => new Date(iso);

describe("getKstNow", () => {
  it("KST 00:00~09:00 에도 한국 날짜/요일을 반환한다 (UTC 기준 전날 버그 방지)", () => {
    // UTC 2026-11-22 15:30 = KST 2026-11-23(월) 00:30
    const n = getKstNow(at("2026-11-22T15:30:00Z"));
    expect(n.date).toBe("2026-11-23");
    expect(n.dayOfWeek).toBe(1);
    expect(n.minutes).toBe(30);
    // KST 08:59 (UTC 전날 23:59)
    const m = getKstNow(at("2026-11-22T23:59:00Z"));
    expect(m.date).toBe("2026-11-23");
    expect(m.minutes).toBe(8 * 60 + 59);
  });

  it("일요일 → 월요일 경계", () => {
    expect(getKstNow(at("2026-11-22T14:59:59+00:00")).dayOfWeek).toBe(0); // KST 일 23:59:59
    expect(getKstNow(at("2026-11-22T15:00:00Z")).dayOfWeek).toBe(1); // KST 월 00:00
  });
});

describe("helpers", () => {
  it("timeToMinutes", () => {
    expect(timeToMinutes("12:40")).toBe(760);
    expect(timeToMinutes("23:30:00")).toBe(1410);
    expect(() => timeToMinutes("24:00")).toThrow();
    expect(() => timeToMinutes("abc")).toThrow();
  });
  it("addDays / dayOfWeekOf (월말·연말)", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(dayOfWeekOf("2026-11-22")).toBe(0);
  });
  it("kstToEpochMs", () => {
    expect(kstToEpochMs("2026-11-23", 0)).toBe(Date.parse("2026-11-23T00:00:00+09:00"));
  });
  it("format", () => {
    expect(formatKstDate("2026-11-21")).toBe("2026년 11월 21일 (토)");
    expect(formatKstDateEn("2026-11-23")).toBe("MON · 2026.11.23");
    expect(weekdayDatesOf("2026-11-25")).toEqual(["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27"]);
    expect(weekdayDatesOf("2026-11-22")[0]).toBe("2026-11-23"); // 일요일 → 다음 주
    expect(weekdayDatesOf("2026-11-28")[0]).toBe("2026-11-30"); // 토요일 → 다음 주
    expect(formatKstDateEn("2026-01-04")).toBe("SUN · 2026.01.04");
    expect(formatDuration(65 * 60_000)).toBe("1시간 5분");
    expect(formatDuration(30_000)).toBe("1분 미만");
  });
});
