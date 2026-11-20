// 임시 IHBS 아이콘 생성기 (외부 라이브러리 없이 PNG 작성).
// 실제 로고로 교체하려면 public/icons/ 의 PNG 4개를 같은 이름·크기로 덮어쓰면 된다. (docs/ADMIN_GUIDE.md 참고)
// 실행: node scripts/generate-icons.mjs
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BRAND = [0x23, 0x39, 0x88]; // lib/theme.ts BRAND_PRIMARY 와 동일하게 유지
const WHITE = [0xff, 0xff, 0xff];

// 5x7 비트맵 글꼴 (필요한 글자만)
const FONT = {
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
};

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, pixel) {
  const stride = size * 4 + 1; // RGBA (불투명). ICO 안의 PNG 는 RGBA 여야 한다
  const raw = Buffer.alloc(size * stride);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [r, g, b] = pixel(x, y);
      const i = y * stride + 1 + x * 4;
      raw[i] = r;
      raw[i + 1] = g;
      raw[i + 2] = b;
      raw[i + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// safeRatio: 글자가 차지할 가로 비율 (maskable 은 안전 영역 80% 안쪽에 들어가도록 더 작게)
function icon(size, safeRatio) {
  const text = "IHBS";
  const cols = text.length * 5 + (text.length - 1); // 글자 사이 1칸
  const scale = Math.floor((size * safeRatio) / cols);
  const w = cols * scale;
  const h = 7 * scale;
  const ox = Math.floor((size - w) / 2);
  const oy = Math.floor((size - h) / 2);
  return png(size, (x, y) => {
    const gx = Math.floor((x - ox) / scale);
    const gy = Math.floor((y - oy) / scale);
    if (x < ox || y < oy || gx >= cols || gy >= 7) return BRAND;
    const ci = Math.floor(gx / 6);
    const cx = gx % 6;
    if (cx === 5) return BRAND;
    return FONT[text[ci]][gy][cx] === "1" ? WHITE : BRAND;
  });
}

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "icons");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "icon-192.png"), icon(192, 0.72));
writeFileSync(join(out, "icon-512.png"), icon(512, 0.72));
writeFileSync(join(out, "icon-maskable-512.png"), icon(512, 0.56));
writeFileSync(join(out, "apple-touch-icon.png"), icon(180, 0.72));
// favicon.ico: PNG 를 그대로 담은 ICO (Next.js 기본 favicon 교체)
const fav = icon(48, 0.8);
const ico = Buffer.alloc(22);
ico.writeUInt16LE(0, 0);
ico.writeUInt16LE(1, 2);
ico.writeUInt16LE(1, 4);
ico[6] = 48;
ico[7] = 48;
ico.writeUInt16LE(1, 10);
ico.writeUInt16LE(32, 12);
ico.writeUInt32LE(fav.length, 14);
ico.writeUInt32LE(22, 18);
writeFileSync(join(out, "..", "..", "app", "favicon.ico"), Buffer.concat([ico, fav]));
console.log("icons written to", out, "+ app/favicon.ico");
