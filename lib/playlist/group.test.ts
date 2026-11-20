import { describe, expect, it } from "vitest";
import type { PlaylistItem } from "@/types/database";
import { groupPlaylists } from "./group";

const p = (date: string, order: number, id = `${date}-${order}`): PlaylistItem => ({
  id, broadcast_date: date, broadcast_title: "점심", song_title: "곡", artist: "가수", description: null, host: null,
  external_url: null, display_order: order, created_at: "", updated_at: "",
});

describe("groupPlaylists", () => {
  it("오늘 목록이 맨 위, 미래 날짜는 숨김, 표시 순서 정렬", () => {
    const { groups, featured } = groupPlaylists([p("2026-11-20", 1), p("2026-11-23", 2), p("2026-11-23", 1), p("2026-11-24", 1)], "2026-11-23");
    expect(groups.map((g) => g.date)).toEqual(["2026-11-23", "2026-11-20"]);
    expect(featured?.isToday).toBe(true);
    expect(featured?.items.map((i) => i.display_order)).toEqual([1, 2]);
  });
  it("오늘 목록이 없으면 가장 최근 날짜가 지난 방송으로", () => {
    const { featured } = groupPlaylists([p("2026-11-18", 1), p("2026-11-20", 1)], "2026-11-23");
    expect(featured?.date).toBe("2026-11-20");
    expect(featured?.isToday).toBe(false);
  });
  it("빈 목록", () => expect(groupPlaylists([], "2026-11-23").featured).toBeNull());
});
