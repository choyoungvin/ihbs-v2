"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { HomeIcon, InstagramIcon, MailIcon, MusicIcon, RadioIcon, ExternalIcon } from "@/components/common/Icons";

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
  "tabbar-item flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium";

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

/** instagramUrl 은 서버에서 safeInstagramUrl() 로 검증된 값만 전달된다. */
export function BottomTabBar({ instagramUrl, liveWindows }: { instagramUrl: string | null; liveWindows: [number, number][] }) {
  const pathname = usePathname();
  const [toast, setToast] = useState(false);
  const onAir = useOnAir(liveWindows);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(false), 2200);
    return () => clearTimeout(t);
  }, [toast]);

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
          <li className="flex flex-1">
            {instagramUrl ? (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`${itemClass} text-muted`}
                aria-label="방송국 인스타그램 (새 창)"
              >
                <span className="relative">
                  <InstagramIcon width={24} height={24} />
                  <ExternalIcon width={11} height={11} className="absolute -right-2 -top-1" />
                </span>
                <span>인스타그램</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setToast(true)}
                className={`${itemClass} text-muted`}
                aria-label="인스타그램 (준비 중)"
              >
                <InstagramIcon width={24} height={24} />
                <span>인스타그램</span>
              </button>
            )}
          </li>
        </ul>
      </nav>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 above-tabbar z-50 flex justify-center px-4">
        {toast && (
          <p className="rounded-full bg-text/90 px-4 py-2.5 text-caption text-white shadow-card">
            인스타그램은 준비 중입니다. 잠시 후 다시 이용해 주세요.
          </p>
        )}
      </div>
    </>
  );
}
