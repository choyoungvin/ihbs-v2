// 방송국 로고(assets/logo-source.jpg)로 화면 로고와 앱 아이콘을 만든다.
// 실행: npm run logo   (더 선명한 원본이 생기면 같은 이름으로 덮어쓰고 다시 실행)
// - 흰 배경을 투명하게 바꾸고 남색 한 가지로 칠한 public/logo.png (화면 로고)
// - 흰 바탕 정사각형 public/icons/*.png 4종 + app/favicon.ico
import sharp from "sharp";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(root, "assets", "logo-source.jpg");
const BG_LEVEL = 235; // 이보다 밝은 픽셀은 배경(투명)
const SOLID_LEVEL = 150; // 이보다 어두운 픽셀은 완전 불투명

const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;

// 1) 로고 영역 찾기 (배경·반사광보다 확실히 어두운 픽셀)
let x0 = W, y0 = H, x1 = 0, y1 = 0;
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 3;
    if (Math.min(data[i], data[i + 1], data[i + 2]) < 200) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
  }
if (x1 <= x0) throw new Error("로고를 찾지 못했어요");
const pad = 6;
x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
const cw = x1 - x0 + 1, ch = y1 - y0 + 1;

// 2) 흰 배경 → 투명 (밝기로 알파를 정하고, 흰색이 섞인 만큼 색을 되돌린다)
const rgba = Buffer.alloc(cw * ch * 4);
for (let y = 0; y < ch; y++)
  for (let x = 0; x < cw; x++) {
    const s = ((y + y0) * W + (x + x0)) * 3;
    const d = (y * cw + x) * 4;
    const m = Math.min(data[s], data[s + 1], data[s + 2]);
    const a = Math.max(0, Math.min(1, (BG_LEVEL - m) / (BG_LEVEL - SOLID_LEVEL)));
    for (let c = 0; c < 3; c++) rgba[d + c] = a > 0 ? Math.max(0, Math.min(255, Math.round((data[s + c] - (1 - a) * BG_LEVEL) / a))) : 0;
    rgba[d + 3] = Math.round(a * 255);
  }
const logoPng = await sharp(rgba, { raw: { width: cw, height: ch, channels: 4 } }).png().toBuffer();

// 화면 로고는 앱 화면(평면·단색)에 맞춰 브랜드 남색 한 가지로 칠한다. 앱 아이콘은 원본 색 그대로.
const BRAND = [0x23, 0x39, 0x88]; // lib/theme.ts BRAND_PRIMARY 와 같게 유지
const mono = Buffer.from(rgba);
for (let i = 0; i < mono.length; i += 4) {
  [mono[i], mono[i + 1], mono[i + 2]] = BRAND;
  if (mono[i + 3] < 64) mono[i + 3] = 0; // 원본의 옅은 반사광·배경 얼룩 제거
}
writeFileSync(join(root, "public", "logo.png"), await sharp(mono, { raw: { width: cw, height: ch, channels: 4 } }).png().toBuffer());

// 3) 아이콘: 흰 바탕 가운데에 로고 (ratio = 로고 가로가 차지하는 비율)
async function icon(size, ratio) {
  const lw = Math.round(size * ratio);
  const mark = await sharp(logoPng).resize({ width: lw }).toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: "#ffffff" } })
    .composite([{ input: mark, gravity: "center" }])
    .png()
    .toBuffer();
}
const out = join(root, "public", "icons");
writeFileSync(join(out, "icon-192.png"), await icon(192, 0.8));
writeFileSync(join(out, "icon-512.png"), await icon(512, 0.8));
writeFileSync(join(out, "icon-maskable-512.png"), await icon(512, 0.62)); // 원형으로 잘려도 안전 영역(지름 80%) 안
writeFileSync(join(out, "apple-touch-icon.png"), await icon(180, 0.8));

// 브라우저 탭 아이콘은 자동으로 둥글게 처리되지 않으니 모서리를 직접 깎는다 (홈 화면 아이콘은 OS 가 깎으므로 네모 유지)
async function rounded(size, ratio) {
  const r = Math.round(size * 0.22);
  const mask = Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${r}" ry="${r}"/></svg>`);
  return sharp(await icon(size, ratio)).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
}
writeFileSync(join(out, "favicon.png"), await rounded(96, 0.88));

// favicon.ico: 48px PNG 를 그대로 담은 ICO
const fav = await rounded(48, 0.92);
const ico = Buffer.alloc(22);
ico.writeUInt16LE(0, 0); ico.writeUInt16LE(1, 2); ico.writeUInt16LE(1, 4);
ico[6] = 48; ico[7] = 48;
ico.writeUInt16LE(1, 10); ico.writeUInt16LE(32, 12);
ico.writeUInt32LE(fav.length, 14); ico.writeUInt32LE(22, 18);
writeFileSync(join(root, "app", "favicon.ico"), Buffer.concat([ico, fav]));

console.log(`logo.png ${cw}x${ch}, icons + favicon.ico written`);
