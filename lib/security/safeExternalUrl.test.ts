import { describe, expect, it } from "vitest";
import { playlistSongUrl, safeExternalUrl, safeInstagramUrl } from "./safeExternalUrl";

describe("safeExternalUrl", () => {
  it("http/https 만 허용", () => {
    expect(safeExternalUrl("https://youtu.be/abc")).toBe("https://youtu.be/abc");
    expect(safeExternalUrl("http://example.com")).toBe("http://example.com/");
  });
  it("위험한 스킴과 잘못된 값 거부", () => {
    for (const bad of ["javascript:alert(1)", " JAVASCRIPT:alert(1)", "data:text/html,x", "file:///etc/passwd", "//evil.com", "", null, 3, "https://user:pw@evil.com"]) {
      expect(safeExternalUrl(bad)).toBeNull();
    }
  });
});

describe("safeInstagramUrl", () => {
  it("instagram.com 호스트만", () => {
    expect(safeInstagramUrl("https://www.instagram.com/ihbs")).toBe("https://www.instagram.com/ihbs");
    expect(safeInstagramUrl("https://instagram.com.evil.com/ihbs")).toBeNull();
    expect(safeInstagramUrl("https://evil.com/instagram.com")).toBeNull();
  });
});

describe("playlistSongUrl", () => {
  it("링크가 없으면 유튜브 검색", () => {
    expect(playlistSongUrl({ external_url: null, artist: "아이유", song_title: "밤편지" })).toBe(
      "https://www.youtube.com/results?search_query=%EC%95%84%EC%9D%B4%EC%9C%A0%20%EB%B0%A4%ED%8E%B8%EC%A7%80",
    );
  });
  it("위험한 링크는 무시하고 검색 링크", () => {
    expect(playlistSongUrl({ external_url: "javascript:alert(1)", artist: "a", song_title: "b" })).toContain("youtube.com/results");
  });
});
