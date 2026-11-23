import CFB from "cfb";
import JSZip from "jszip";
import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { hwpSectionText, hwpText, hwpxText } from "./extractText";

/** PARA_TEXT 레코드 하나 만들기 (UTF-16LE 글자 + 제어 문자) */
function paraText(units: number[]): Buffer {
  const body = Buffer.alloc(units.length * 2);
  units.forEach((u, i) => body.writeUInt16LE(u, i * 2));
  const head = Buffer.alloc(4);
  head.writeUInt32LE((body.length << 20) | 67);
  return Buffer.concat([head, body]);
}
const chars = (s: string) => [...s].map((c) => c.charCodeAt(0));

describe("hwp 본문 추출", () => {
  it("문단 글자·줄바꿈을 읽고 표 같은 넓은 제어 문자(8칸)는 건너뜀", () => {
    const table = [11, 0x7462, 0x6c20, 0, 0, 0, 0, 11]; // 표 제어: 8칸 통째로 무시
    const rec = Buffer.concat([paraText([...chars("안녕"), 10, ...chars("하세요"), 13]), paraText([...table, ...chars("둘째 문단"), 13])]);
    expect(hwpSectionText(rec)).toBe("안녕\n하세요\n둘째 문단");
  });

  it("압축된 .hwp 파일 전체 (FileHeader + BodyText/Section0)", () => {
    const doc = CFB.utils.cfb_new();
    const header = Buffer.alloc(256);
    header.write("HWP Document File");
    header.writeUInt32LE(1, 36); // 압축
    CFB.utils.cfb_add(doc, "/FileHeader", header);
    CFB.utils.cfb_add(doc, "/BodyText/Section0", deflateRawSync(paraText([...chars("점심방송 대본"), 13])));
    const buf = Buffer.from(CFB.write(doc, { type: "buffer" }) as Uint8Array);
    expect(hwpText(buf)).toBe("점심방송 대본");
  });

  it("암호 걸린 문서는 null", () => {
    const doc = CFB.utils.cfb_new();
    const header = Buffer.alloc(256);
    header.writeUInt32LE(0b11, 36);
    CFB.utils.cfb_add(doc, "/FileHeader", header);
    expect(hwpText(Buffer.from(CFB.write(doc, { type: "buffer" }) as Uint8Array))).toBeNull();
  });
});

describe("hwpx 본문 추출", () => {
  it("section XML 의 문단별 글자, 줄바꿈·특수문자 처리", async () => {
    const zip = new JSZip();
    zip.file(
      "Contents/section0.xml",
      '<hs:sec><hp:p><hp:run><hp:t>오늘의 &amp; 사연</hp:t></hp:run></hp:p><hp:p><hp:run><hp:t>첫 줄<hp:lineBreak/>둘째 줄</hp:t></hp:run></hp:p></hs:sec>',
    );
    const buf = await zip.generateAsync({ type: "nodebuffer" });
    expect(await hwpxText(buf)).toBe("오늘의 & 사연\n첫 줄\n둘째 줄");
  });
});
