import { describe, expect, it } from "vitest";
import { getKstDateString } from "@/lib/time/kst";
import { broadcastSchema, isValidDate, noticeSchema, playlistSchema, scriptSchema, settingsSchema } from "./admin";

const weekly = { title: "점심방송", schedule_type: "weekly", day_of_week: "1", broadcast_time: "12:40", end_time: "13:00", is_cancelled: false };

describe("broadcastSchema", () => {
  it("weekly: 요일 필수, 휴방일 정리(중복 제거/정렬)", () => {
    const r = broadcastSchema.parse({ ...weekly, cancelled_dates: "2026-12-07, 2026-11-30\n2026-12-07" });
    expect(r).toMatchObject({ day_of_week: 1, broadcast_date: null, cancelled_dates: ["2026-11-30", "2026-12-07"] });
    expect(broadcastSchema.safeParse({ ...weekly, day_of_week: "" }).success).toBe(false);
  });
  it("date: 날짜 필수, 요일/휴방일은 비움", () => {
    const r = broadcastSchema.parse({ ...weekly, schedule_type: "date", broadcast_date: "2026-11-23", cancelled_dates: "2026-11-30" });
    expect(r).toMatchObject({ day_of_week: null, broadcast_date: "2026-11-23", cancelled_dates: [] });
    expect(broadcastSchema.safeParse({ ...weekly, schedule_type: "date", broadcast_date: "" }).success).toBe(false);
  });
  it("자정 넘김은 허용, 시작=종료는 거부", () => {
    expect(broadcastSchema.safeParse({ ...weekly, broadcast_time: "23:30", end_time: "01:00" }).success).toBe(true);
    expect(broadcastSchema.safeParse({ ...weekly, end_time: "12:40" }).success).toBe(false);
  });
  it("잘못된 휴방일 거부", () => {
    expect(broadcastSchema.safeParse({ ...weekly, cancelled_dates: "2026-02-30" }).success).toBe(false);
  });
});

describe("기타 스키마", () => {
  it("isValidDate", () => {
    expect(isValidDate("2026-02-28")).toBe(true);
    expect(isValidDate("2026-02-29")).toBe(false);
  });
  it("playlist 외부 링크는 http/https 만", () => {
    const base = { broadcast_date: "2026-11-23", song_title: "곡", artist: "가수", display_order: "1" };
    expect(playlistSchema.safeParse({ ...base, external_url: "javascript:alert(1)" }).success).toBe(false);
    expect(playlistSchema.parse({ ...base, external_url: "" }).external_url).toBeNull();
  });
  it("script: 방송을 연결하면 날짜 필수, 파일명은 uuid 형식만", () => {
    const base = { title: "대본", is_public: true };
    expect(scriptSchema.safeParse({ ...base, broadcast_id: "11111111-1111-1111-1111-111111111111" }).success).toBe(false);
    expect(scriptSchema.safeParse({ ...base, file_path: "../../etc/passwd" }).success).toBe(false);
    const r = scriptSchema.parse({ ...base, file_path: "11111111-1111-1111-1111-111111111111.pdf", file_name: "대본.pdf" });
    expect(r.file_type).toBe("pdf");
  });
  it("settings 인스타그램 주소 검증", () => {
    const base = { station_name: "IHBS", contact_email_public: false };
    expect(settingsSchema.safeParse({ ...base, instagram_url: "https://evil.com" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...base, instagram_url: "https://www.instagram.com/ihbs" }).success).toBe(true);
  });
});

describe("noticeSchema 작성일", () => {
  const base = { title: "공지", content: "내용", is_public: true };
  it("지난 날짜와 오늘은 되고, 미래 날짜·잘못된 날짜는 막는다", () => {
    expect(noticeSchema.safeParse({ ...base, created_date: "2026-03-02" }).success).toBe(true);
    expect(noticeSchema.safeParse({ ...base, created_date: getKstDateString() }).success).toBe(true);
    expect(noticeSchema.safeParse({ ...base, created_date: "2999-01-01" }).success).toBe(false);
    expect(noticeSchema.safeParse({ ...base, created_date: "2026-02-30" }).success).toBe(false);
    expect(noticeSchema.safeParse(base).success).toBe(false);
  });
});
