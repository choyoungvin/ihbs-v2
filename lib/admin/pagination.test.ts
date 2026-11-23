import { describe, expect, it } from "vitest";
import { countPages, pageOf, pageWindow, parsePage } from "./pagination";

describe("pagination", () => {
  it("parsePage: 이상한 값은 1", () => {
    expect(parsePage("3")).toBe(3);
    for (const v of [undefined, "", "0", "-2", "1.5", "abc", ["2"]]) expect(parsePage(v as never)).toBe(1);
  });
  it("countPages: 0개여도 1페이지", () => {
    expect(countPages(0)).toBe(1);
    expect(countPages(10)).toBe(1);
    expect(countPages(11)).toBe(2);
  });
  it("pageOf: 배열 자르기", () => {
    const all = Array.from({ length: 45 }, (_, i) => i);
    expect(pageOf(all, 5)).toEqual({ rows: [40, 41, 42, 43, 44], page: 5, totalPages: 5 });
    expect(pageOf(all, 9).rows).toEqual([]);
  });
  it("pageWindow: 10개씩 묶음", () => {
    expect(pageWindow(1, 3)).toEqual({ start: 1, end: 3 });
    expect(pageWindow(10, 25)).toEqual({ start: 1, end: 10 });
    expect(pageWindow(11, 25)).toEqual({ start: 11, end: 20 });
    expect(pageWindow(23, 25)).toEqual({ start: 21, end: 25 });
    expect(pageWindow(99, 25)).toEqual({ start: 21, end: 25 });
  });
});
