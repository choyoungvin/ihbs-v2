import { describe, expect, it } from "vitest";
import type { Broadcast } from "@/types/database";
import { getNextBroadcast, getNextChangeAt, getOnAir, getTodayBroadcasts, isScriptVisible } from "./resolveStatus";

const kst = (date: string, time: string) => new Date(`${date}T${time}:00+09:00`);
// 2026-11-23 = 월요일, 2026-11-22 = 일요일

let seq = 0;
function b(p: Partial<Broadcast>): Broadcast {
  return {
    id: p.id ?? `b${++seq}`,
    title: "방송",
    schedule_type: "weekly",
    day_of_week: 1,
    broadcast_date: null,
    broadcast_time: "12:40",
    end_time: "13:00",
    host: null,
    corner_name: null,
    description: null,
    is_cancelled: false,
    cancelled_dates: [],
    created_at: "",
    updated_at: "",
    ...p,
  };
}

const lunch = b({ id: "lunch", day_of_week: 1 });

describe("방송 시작/종료 경계", () => {
  const status = (t: string) => getTodayBroadcasts([lunch], kst("2026-11-23", t))[0].status;
  it("시작 직전은 예정", () => expect(status("12:39")).toBe("scheduled"));
  it("시작 시각부터 방송 중", () => expect(status("12:40")).toBe("on_air"));
  it("종료 직전은 방송 중", () => expect(getTodayBroadcasts([lunch], new Date(kst("2026-11-23", "13:00").getTime() - 1))[0].status).toBe("on_air"));
  it("종료 시각부터 종료", () => expect(status("13:00")).toBe("completed"));
});

describe("KST 새벽 (00:00~09:00)", () => {
  it("월요일 새벽에는 월요일 방송이 '오늘' 목록에 예정으로 나온다", () => {
    const list = getTodayBroadcasts([lunch, b({ day_of_week: 0 })], kst("2026-11-23", "07:00"));
    expect(list).toHaveLength(1);
    expect(list[0].broadcast.id).toBe("lunch");
    expect(list[0].status).toBe("scheduled");
  });
});

describe("자정 넘김 방송 (23:30~01:00)", () => {
  const night = b({ id: "night", day_of_week: 0, broadcast_time: "23:30", end_time: "01:00" });
  it("일요일 23:45 방송 중", () => expect(getOnAir([night], kst("2026-11-22", "23:45"))?.broadcast.id).toBe("night"));
  it("월요일 00:30 에도 방송 중 (일→월 경계, 어제 시작분 포함)", () => {
    const now = kst("2026-11-23", "00:30");
    expect(getOnAir([night], now)?.broadcast.id).toBe("night");
    expect(getTodayBroadcasts([night], now)[0].date).toBe("2026-11-22");
  });
  it("월요일 01:00 종료", () => {
    expect(getOnAir([night], kst("2026-11-23", "01:00"))).toBeNull();
    expect(getTodayBroadcasts([night], kst("2026-11-23", "01:00"))[0].status).toBe("completed");
  });
});

describe("휴방", () => {
  it("weekly 특정 날짜 휴방 (cancelled_dates)", () => {
    const x = b({ cancelled_dates: ["2026-11-23"] });
    expect(getTodayBroadcasts([x], kst("2026-11-23", "12:50"))[0].status).toBe("cancelled");
    expect(getTodayBroadcasts([x], kst("2026-11-30", "12:50"))[0].status).toBe("on_air");
  });
  it("date 유형 is_cancelled", () => {
    const x = b({ schedule_type: "date", day_of_week: null, broadcast_date: "2026-11-23", is_cancelled: true });
    expect(getTodayBroadcasts([x], kst("2026-11-23", "12:50"))[0].status).toBe("cancelled");
    expect(getOnAir([x], kst("2026-11-23", "12:50"))).toBeNull();
  });
  it("다음 방송 계산에서 휴방은 건너뛴다", () => {
    const x = b({ cancelled_dates: ["2026-11-30"] });
    expect(getNextBroadcast([x], kst("2026-11-23", "14:00"))?.date).toBe("2026-12-07");
  });
});

describe("weekly + date 혼합", () => {
  it("같은 날 weekly 와 date 방송이 시작 시각 순으로 나온다", () => {
    const special = b({ id: "special", schedule_type: "date", day_of_week: null, broadcast_date: "2026-11-23", broadcast_time: "09:00", end_time: "09:30" });
    const otherDay = b({ id: "other", schedule_type: "date", day_of_week: null, broadcast_date: "2026-11-24" });
    const list = getTodayBroadcasts([lunch, special, otherDay], kst("2026-11-23", "10:00"));
    expect(list.map((o) => [o.broadcast.id, o.status])).toEqual([
      ["special", "completed"],
      ["lunch", "scheduled"],
    ]);
  });
});

describe("다음 방송 / 갱신 타이머", () => {
  it("오늘 방송 종료 후에는 다음 주 같은 요일", () => {
    const next = getNextBroadcast([lunch], kst("2026-11-23", "13:30"));
    expect(next?.date).toBe("2026-11-30");
  });
  it("남은 시간", () => {
    expect(getNextBroadcast([lunch], kst("2026-11-23", "12:00"))?.msUntilStart).toBe(40 * 60_000);
  });
  it("다음 상태 변화 시각: 시작 → 종료", () => {
    expect(getNextChangeAt([lunch], kst("2026-11-23", "12:00"))).toBe(kst("2026-11-23", "12:40").getTime());
    expect(getNextChangeAt([lunch], kst("2026-11-23", "12:50"))).toBe(kst("2026-11-23", "13:00").getTime());
  });
  it("방송이 없으면 null", () => {
    expect(getNextBroadcast([], kst("2026-11-23", "12:00"))).toBeNull();
  });
});

describe("대본 공개 규칙", () => {
  const script = { is_public: true, broadcast_id: "lunch", broadcast_date: "2026-11-23" };
  it("방송 종료 직전에는 비공개, 종료 직후 공개", () => {
    expect(isScriptVisible(script, lunch, new Date(kst("2026-11-23", "13:00").getTime() - 1))).toBe(false);
    expect(isScriptVisible(script, lunch, kst("2026-11-23", "13:00"))).toBe(true);
  });
  it("공개 승인을 안 하면 비공개", () => {
    expect(isScriptVisible({ ...script, is_public: false }, lunch, kst("2026-11-24", "09:00"))).toBe(false);
  });
  it("방송에 연결되지 않은 대본은 비공개", () => {
    expect(isScriptVisible({ ...script, broadcast_id: null }, null, kst("2026-11-24", "09:00"))).toBe(false);
    expect(isScriptVisible(script, null, kst("2026-11-24", "09:00"))).toBe(false);
  });
  it("휴방일 대본은 비공개, 휴방 해제 시 다시 공개", () => {
    const off = { ...lunch, cancelled_dates: ["2026-11-23"] };
    expect(isScriptVisible(script, off, kst("2026-11-24", "09:00"))).toBe(false);
    expect(isScriptVisible(script, lunch, kst("2026-11-24", "09:00"))).toBe(true);
  });
  it("자정 넘김 방송은 다음날 종료 시각 이후 공개", () => {
    const night = b({ id: "night", day_of_week: 0, broadcast_time: "23:30", end_time: "01:00" });
    const s = { is_public: true, broadcast_id: "night", broadcast_date: "2026-11-22" };
    expect(isScriptVisible(s, night, kst("2026-11-23", "00:59"))).toBe(false);
    expect(isScriptVisible(s, night, kst("2026-11-23", "01:00"))).toBe(true);
  });
  it("방송 요일과 대본 날짜가 맞지 않으면 비공개", () => {
    expect(isScriptVisible({ ...script, broadcast_date: "2026-11-24" }, lunch, kst("2026-11-25", "09:00"))).toBe(false);
  });
});
