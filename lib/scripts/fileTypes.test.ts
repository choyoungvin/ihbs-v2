import { describe, expect, it } from "vitest";
import { validateScriptFile, withDownloadName } from "./fileTypes";

const ok = (name: string, type: string, size = 1000) => validateScriptFile({ name, type, size });

describe("validateScriptFile", () => {
  it("한글 파일은 브라우저가 주는 MIME 과 상관없이 확장자로 통과", () => {
    for (const type of ["", "application/octet-stream", "application/x-hwp", "application/haansofthwp", "application/x-something"]) expect(ok("대본.hwp", type)).toBeNull();
    for (const type of ["", "application/zip", "application/hwp+zip", "application/vnd.hancom.hwpx"]) expect(ok("대본.HWPX", type)).toBeNull();
  });
  it("PDF·워드는 MIME 도 맞아야 함, 다른 확장자·빈 파일·20MB 초과는 거부", () => {
    expect(ok("a.pdf", "application/pdf")).toBeNull();
    expect(ok("a.pdf", "text/html")).not.toBeNull();
    expect(ok("a.exe", "application/octet-stream")).not.toBeNull();
    expect(ok("a.hwp", "", 0)).not.toBeNull();
    expect(ok("a.hwp", "", 15 * 1024 * 1024)).toBeNull();
    expect(ok("a.hwp", "", 20 * 1024 * 1024 + 1)).not.toBeNull();
  });
});

describe("withDownloadName", () => {
  it("이름을 한 번만 인코딩하고 한글 자모를 합친다", () => {
    const nfd = "함께.hwp".normalize("NFD");
    const out = new URL(withDownloadName("https://x.supabase.co/storage/v1/object/sign/scripts/a.hwp?token=t", nfd));
    expect(out.searchParams.get("download")).toBe("함께.hwp");
    expect(out.searchParams.get("token")).toBe("t");
  });
});
