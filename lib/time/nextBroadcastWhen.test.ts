import { describe, expect, it } from "vitest";
import { nextBroadcastWhen } from "./kst";

const H = 60 * 60_000;

describe("nextBroadcastWhen", () => {
  const today = "2026-11-24"; // 화
  it("오늘: 1시간 넘게 남으면 '오늘', 안이면 분, 1분 이하면 곧 시작", () => {
    expect(nextBroadcastWhen(today, today, 8 * H)).toEqual({ text: "오늘", soon: false });
    expect(nextBroadcastWhen(today, today, 35 * 60_000 - 10)).toEqual({ text: "35분 후", soon: true });
    expect(nextBroadcastWhen(today, today, 30_000)).toEqual({ text: "곧 시작", soon: true });
  });
  it("내일 / 이번 주 요일 / 그 뒤는 날짜", () => {
    expect(nextBroadcastWhen("2026-11-25", today, 20 * H).text).toBe("내일");
    expect(nextBroadcastWhen("2026-11-27", today, 70 * H).text).toBe("금요일");
    expect(nextBroadcastWhen("2026-12-01", today, 160 * H).text).toBe("12월 1일 (화)");
  });
});
