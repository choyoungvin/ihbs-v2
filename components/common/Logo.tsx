import Image from "next/image";
import logo from "@/public/logo.png";

/**
 * 방송국 로고 (public/logo.png, npm run logo 로 생성).
 * 정적 import 라 파일이 바뀌면 주소(해시)도 바뀌어 옛 이미지 캐시가 남지 않는다.
 * 크기를 width/height 속성으로 박아 CSS 가 늦게 와도(사파리 캐시 등) 커지지 않게 한다.
 */
export function Logo({ height, priority = false, className = "" }: { height: number; priority?: boolean; className?: string }) {
  return <Image src={logo} alt="IHBS" width={Math.round((height * logo.width) / logo.height)} height={height} className={`shrink-0 ${className}`} priority={priority} />;
}
