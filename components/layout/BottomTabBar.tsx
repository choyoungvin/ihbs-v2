"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { HomeIcon, MailIcon, MusicIcon, RadioIcon } from "@/components/common/Icons";

const TABS = [
  { href: "/", label: "홈", Icon: HomeIcon },
  { href: "/broadcast", label: "방송", Icon: RadioIcon },
  { href: "/request", label: "사연·신청곡", Icon: MailIcon },
  { href: "/playlist", label: "플레이리스트", Icon: MusicIcon },
] as const;

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

const itemClass =
  "tabbar-item relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium";

/** 방송 중이면 true. 서버가 준 오늘 방송 시간대로 30초마다 다시 계산한다 (첫 그림은 false 라 hydration 불일치 없음) */
function useOnAir(liveWindows: [number, number][]) {
  const [onAir, setOnAir] = useState(false);
  useEffect(() => {
    const check = () => setOnAir(liveWindows.some(([s, e]) => Date.now() >= s && Date.now() < e));
    check();
    const t = setInterval(check, 30_000);
    return () => clearInterval(t);
  }, [liveWindows]);
  return onAir;
}

export function BottomTabBar({ liveWindows }: { liveWindows: [number, number][] }) {
  const pathname = usePathname();
  const onAir = useOnAir(liveWindows);


  return (
    <>
      <nav className="tabbar" aria-label="주요 메뉴">
        <ul className="mx-auto flex max-w-screen-sm">
          {TABS.map(({ href, label, Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href} className="flex flex-1">
                <Link
                  href={href}
                  prefetch
                  aria-current={active ? "page" : undefined}
                  aria-label={href === "/broadcast" && onAir ? `${label} (지금 방송 중)` : undefined}
                  className={`${itemClass} ${active ? "text-brand" : "text-muted"}`}
                >
                  {active && <span aria-hidden="true" className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-brand" />}
                  <span className="relative">
                    <Icon width={24} height={24} strokeWidth={active ? 2.3 : 1.9} />
                    {href === "/broadcast" && onAir && (
                      <span aria-hidden="true" className="onair-dot absolute -right-1 -top-0.5 size-2.5 rounded-full bg-onair ring-2 ring-white" />
                    )}
                  </span>
                  <span>{label}</span>
                </Link>
              </li>
            );
          })}
          {/* 다섯 번째 자리는 비워 둠 (나중에 넣을 메뉴 자리, 탭 너비 유지) */}
          <li className="flex flex-1" aria-hidden="true" />
        </ul>
      </nav>
    </>
  );
}
