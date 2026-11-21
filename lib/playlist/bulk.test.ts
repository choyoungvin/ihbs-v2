import { describe, expect, it } from "vitest";
import { parseBulkSongs } from "./bulk";

describe("parseBulkSongs", () => {
  it("한 줄에 한 곡, 빈 줄 무시, 링크 선택", () => {
    const { songs, errors } = parseBulkSongs("Hype Boy - NewJeans\n\n밤양갱 - 비비 | https://youtu.be/abc\n");
    expect(errors).toEqual([]);
    expect(songs).toEqual([
      { song_title: "Hype Boy", artist: "NewJeans", external_url: undefined },
      { song_title: "밤양갱", artist: "비비", external_url: "https://youtu.be/abc" },
    ]);
  });
  it("곡 제목 안의 ' - '는 마지막 기준으로 나눈다", () => {
    expect(parseBulkSongs("Love Me - Remix - 가수").songs[0]).toMatchObject({ song_title: "Love Me - Remix", artist: "가수" });
  });
  it("형식 오류는 줄 번호와 함께, 빈 입력·20곡 초과도 오류", () => {
    expect(parseBulkSongs("제목만\nA - B").errors).toEqual(['1번째 줄: "곡 제목 - 가수명" 형식으로 입력해 주세요.']);
    expect(parseBulkSongs(" - 가수").errors).toHaveLength(1);
    expect(parseBulkSongs("  \n").errors).toHaveLength(1);
    expect(parseBulkSongs(Array.from({ length: 21 }, (_, i) => `곡${i} - 가수`).join("\n")).errors).toHaveLength(1);
  });
});
