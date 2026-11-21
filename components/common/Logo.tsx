import Image from "next/image";

const RATIO = 804 / 312; // public/logo.png 가로/세로

/** 방송국 로고 (public/logo.png, npm run logo 로 생성). 크기를 width/height 속성으로 박아 CSS 가 늦게 와도(사파리 캐시 등) 커지지 않게 한다 */
export function Logo({ height, priority = false }: { height: number; priority?: boolean }) {
  return <Image src="/logo.png" alt="IHBS" width={Math.round(height * RATIO)} height={height} className="shrink-0" priority={priority} />;
}
