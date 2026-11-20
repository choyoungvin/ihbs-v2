import { describe, expect, it } from "vitest";
import { sanitizeScriptHtml } from "./sanitize";

describe("sanitizeScriptHtml", () => {
  it("스크립트, 이벤트 핸들러, javascript: 링크 제거", () => {
    const out = sanitizeScriptHtml(
      '<p onclick="x()">안녕<script>alert(1)</script></p><a href="javascript:alert(1)">a</a><img src=x onerror=alert(1)><iframe src="https://e.com"></iframe>',
    );
    expect(out).not.toMatch(/script|onclick|onerror|javascript:|<img|<iframe/i);
    expect(out).toContain("<p>안녕</p>");
  });
  it("안전한 링크는 새 창 + noopener", () => {
    expect(sanitizeScriptHtml('<a href="https://ihbs.kr">x</a>')).toBe('<a href="https://ihbs.kr" target="_blank" rel="noopener noreferrer">x</a>');
  });
});
