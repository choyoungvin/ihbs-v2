import { describe, expect, it } from "vitest";
import { stationFullName } from "./theme";

describe("stationFullName", () => {
  it("학교 이름을 한 번만 붙인다", () => {
    expect(stationFullName("교육방송국")).toBe("인하공업전문대학 교육방송국");
    expect(stationFullName("인하공업전문대학 교육방송국")).toBe("인하공업전문대학 교육방송국");
    expect(stationFullName(null)).toBe("인하공업전문대학 교육방송국 IHBS");
  });
});
