import CFB from "cfb";
import JSZip from "jszip";
import { inflateRawSync } from "node:zlib";

/**
 * 대본 파일에서 본문 글자만 꺼낸다 (웹에서 워드처럼 읽기용). 서식·표·그림은 빠진다.
 * 실패하거나 글자가 없으면 null → 화면은 다운로드 버튼으로 대신한다.
 */

const PARA_TEXT = 67; // HWPTAG_BEGIN(16) + 51
// 8글자(16바이트)를 차지하는 확장·인라인 제어 문자 (표, 그림, 각주 등)
const WIDE_CONTROLS = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23]);

/** 한글 5.0 레코드 묶음(압축 해제된 BodyText 섹션)에서 문단 글자 추출 */
export function hwpSectionText(data: Buffer): string {
  const lines: string[] = [];
  let off = 0;
  while (off + 4 <= data.length) {
    const head = data.readUInt32LE(off);
    off += 4;
    const tag = head & 0x3ff;
    let size = head >>> 20;
    if (size === 0xfff) {
      if (off + 4 > data.length) break;
      size = data.readUInt32LE(off);
      off += 4;
    }
    if (tag === PARA_TEXT) {
      let text = "";
      for (let i = off; i + 1 < off + size; ) {
        const c = data.readUInt16LE(i);
        if (c >= 32) {
          text += String.fromCharCode(c);
          i += 2;
        } else if (WIDE_CONTROLS.has(c)) {
          if (c === 9) text += "\t";
          i += 16;
        } else {
          if (c === 10) text += "\n";
          if (c === 30 || c === 31) text += " ";
          i += 2;
        }
      }
      lines.push(text);
    }
    off += size;
  }
  return lines.join("\n");
}

/** .hwp (한글 97 이후 5.0 바이너리) */
export function hwpText(buf: Buffer): string | null {
  const doc = CFB.read(buf, { type: "buffer" });
  const header = CFB.find(doc, "FileHeader");
  if (!header?.content) return null;
  const props = Buffer.from(header.content as Uint8Array).readUInt32LE(36);
  if (props & 0b110) return null; // 암호 걸린 문서·배포용 문서는 본문을 읽을 수 없음
  const compressed = (props & 1) === 1;
  const sections = doc.FullPaths.map((p, i) => ({ m: /\/BodyText\/Section(\d+)$/.exec(p), i }))
    .filter((s): s is { m: RegExpExecArray; i: number } => !!s.m)
    .sort((a, b) => Number(a.m[1]) - Number(b.m[1]));
  const text = sections
    .map(({ i }) => {
      const raw = Buffer.from(doc.FileIndex[i].content as Uint8Array);
      return hwpSectionText(compressed ? inflateRawSync(raw) : raw);
    })
    .join("\n");
  return text.trim() ? text : null;
}

const decodeXml = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&amp;/g, "&");

/** .hwpx (한글 2014 이후, zip 안의 XML) */
export async function hwpxText(buf: Buffer): Promise<string | null> {
  const zip = await JSZip.loadAsync(buf);
  const names = Object.keys(zip.files)
    .filter((n) => /^Contents\/section\d+\.xml$/i.test(n))
    .sort((a, b) => Number(/\d+/.exec(a)![0]) - Number(/\d+/.exec(b)![0]));
  const parts: string[] = [];
  for (const name of names) {
    const xml = await zip.files[name].async("string");
    for (const para of xml.split(/<\/hp:p>/)) {
      const runs = [...para.matchAll(/<hp:t(?:\s[^>]*)?>([\s\S]*?)<\/hp:t>/g)].map((m) =>
        decodeXml(m[1].replace(/<hp:lineBreak\s*\/>/g, "\n").replace(/<hp:tab[^>]*\/>/g, "\t").replace(/<[^>]+>/g, "")),
      );
      if (runs.length) parts.push(runs.join(""));
    }
  }
  const text = parts.join("\n");
  return text.trim() ? text : null;
}

/** PDF (글자가 들어 있는 PDF만. 스캔 이미지 PDF는 null) */
export async function pdfText(buf: Buffer): Promise<string | null> {
  const { extractText } = await import("unpdf");
  const { text } = await extractText(new Uint8Array(buf), { mergePages: true });
  return text.trim() ? text : null;
}
