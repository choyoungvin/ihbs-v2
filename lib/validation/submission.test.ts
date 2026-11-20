import { describe, expect, it } from "vitest";
import { submissionSchema, toRow } from "./submission";

const base = { type: "story", nickname: "학우", content: "안녕하세요", privacyAgreed: true };

describe("submissionSchema", () => {
  it("정상 사연", () => {
    const r = submissionSchema.parse(base);
    expect(toRow(r)).toEqual({
      table: "stories",
      row: { nickname: "학우", is_anonymous: false, contact_allowed: false, contact_info: null, privacy_agreed: true, category: "story", content: "안녕하세요" },
    });
  });
  it("개인정보 동의 없으면 거부", () => {
    expect(submissionSchema.safeParse({ ...base, privacyAgreed: false }).success).toBe(false);
  });
  it("공백만 있는 내용 거부", () => {
    expect(submissionSchema.safeParse({ ...base, content: "   \n " }).success).toBe(false);
  });
  it("길이 제한", () => {
    expect(submissionSchema.safeParse({ ...base, content: "가".repeat(2001) }).success).toBe(false);
  });
  it("허용되지 않은 유형 거부", () => {
    expect(submissionSchema.safeParse({ ...base, type: "suggestion" }).success).toBe(false);
  });
  it("신청곡은 곡 제목/가수 필수, 연락처는 선택", () => {
    expect(submissionSchema.safeParse({ ...base, type: "song", content: "" }).success).toBe(false);
    const r = submissionSchema.parse({ type: "song", isAnonymous: true, nickname: "숨김", songTitle: "밤편지", artist: "아이유", privacyAgreed: true });
    expect(toRow(r)).toMatchObject({ table: "song_requests", row: { nickname: null, song_title: "밤편지", artist: "아이유", contact_info: null } });
  });
  it("연락 동의를 안 하면 연락처는 저장하지 않는다", () => {
    const r = submissionSchema.parse({ ...base, contactAllowed: false, contactInfo: "010-0000-0000" });
    expect(toRow(r).row.contact_info).toBeNull();
  });
});
