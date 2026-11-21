import Image from "next/image";

/** 방송국 로고 (public/logo.png, npm run logo 로 생성). 높이는 className 으로 지정 */
export function Logo({ className = "h-8 w-auto", priority = false }: { className?: string; priority?: boolean }) {
  return <Image src="/logo.png" alt="IHBS" width={804} height={312} className={className} priority={priority} />;
}
