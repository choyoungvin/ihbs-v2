import { describe, expect, it } from "vitest";
import { noticeFileOpen, parseAttachments, validateNoticeFile } from "./attachments";

const id = "123e4567-e89b-12d3-a456-426614174000";

describe("notice attachments", () => {
  it("확장자·용량 검사", () => {
    expect(validateNoticeFile({ name: "표.XLSX", size: 10 })).toBeNull();
    expect(validateNoticeFile({ name: "공지.hwp", size: 10 })).toBeNull();
    expect(validateNoticeFile({ name: "a.exe", size: 10 })).not.toBeNull();
    expect(validateNoticeFile({ name: "a.png", size: 21 * 1024 * 1024 })).not.toBeNull();
  });
  it("여는 방식", () => {
    expect(noticeFileOpen(`${id}.png`)).toBe("image");
    expect(noticeFileOpen(`${id}.pdf`)).toBe("view");
    expect(noticeFileOpen(`${id}.hwp`)).toBe("download");
  });
  it("폼 값 검증: 저장 이름 규칙과 개수 제한", () => {
    expect(parseAttachments("")).toEqual([]);
    expect(parseAttachments(JSON.stringify([{ path: `${id}.pdf`, name: "안내.pdf", size: 3 }]))).toHaveLength(1);
    expect(parseAttachments(JSON.stringify([{ path: "../x.pdf", name: "x", size: 1 }]))).toBeNull();
    expect(parseAttachments(JSON.stringify(Array(6).fill({ path: `${id}.pdf`, name: "a", size: 1 })))).toBeNull();
    expect(parseAttachments("{not json")).toBeNull();
  });
});
