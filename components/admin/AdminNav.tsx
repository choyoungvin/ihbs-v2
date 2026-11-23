"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { CloseIcon, MenuIcon } from "@/components/common/Icons";

const ITEMS = [
  { href: "/admin", label: "대시보드" },
  { href: "/admin/schedules", label: "방송 스케줄" },
  { href: "/admin/scripts", label: "대본" },
  { href: "/admin/playlists", label: "플레이리스트" },
  { href: "/admin/stories", label: "사연" },
  { href: "/admin/song-requests", label: "신청곡" },
  { href: "/admin/notices", label: "공지" },
  { href: "/admin/members", label: "방송국원", superOnly: true },
  { href: "/admin/settings", label: "설정", regularOnly: true },
  { href: "/admin/account", label: "내 계정" },
];

/** 앱 홈으로 돌아가기 (로그인은 유지돼서 홈의 'Staff ›' 로 다시 바로 들어올 수 있음) */
const studentLink = (onClick?: () => void) => (
  <Link
    href="/"
    onClick={onClick}
    className="flex min-h-11 items-center gap-1.5 rounded-control px-4 text-body font-semibold text-muted ring-1 ring-line hover:bg-brand-soft hover:text-brand"
  >
    <span aria-hidden="true">←</span> IHBS 홈
  </Link>
);

const isActive = (pathname: string, href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

/** PC: 왼쪽 세로 메뉴 / 모바일: 삼선 버튼 → 전체 화면 메뉴 (account: 이름·권한·로그아웃) */
export function AdminNav({ isSuperAdmin, isRegular, account }: { isSuperAdmin: boolean; isRegular: boolean; account: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = ITEMS.filter((i) => (!("superOnly" in i) || isSuperAdmin) && (!("regularOnly" in i) || isRegular));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <nav aria-label="관리자 메뉴" className="hidden lg:mt-4 lg:block">
        <ul className="flex flex-col gap-1">
          {items.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center rounded-control px-4 text-body font-semibold ${
                    active ? "bg-brand text-white" : "bg-surface text-muted hover:bg-brand-soft hover:text-brand"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-3">{studentLink()}</div>
      </nav>

      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="메뉴 열기"
        aria-expanded={open}
        aria-controls="admin-mobile-menu"
        className="touch-target -mr-2 flex size-11 items-center justify-center rounded-full text-text active:bg-surface lg:hidden"
      >
        <MenuIcon width={26} height={26} />
      </button>

      {open && (
        <div
          id="admin-mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="관리자 메뉴"
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-background px-5 pb-[calc(var(--safe-bottom)+24px)] pt-[calc(var(--safe-top)+16px)] lg:hidden"
        >
          <div className="flex items-center justify-between">
            <p className="text-body font-bold">메뉴</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="메뉴 닫기"
              autoFocus
              className="touch-target -mr-2 flex size-11 items-center justify-center rounded-full text-text active:bg-surface"
            >
              <CloseIcon width={26} height={26} />
            </button>
          </div>
          <nav aria-label="관리자 메뉴" className="mt-4">
            <ul className="overflow-hidden rounded-card bg-surface shadow-card">
              {items.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href} className="border-b border-line last:border-0">
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-14 items-center justify-between px-5 text-body font-semibold ${active ? "text-brand" : "text-text"}`}
                    >
                      {item.label}
                      {active && <span className="size-2 rounded-full bg-brand" aria-hidden="true" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="mt-3 [&>a]:min-h-14 [&>a]:bg-surface [&>a]:px-5">{studentLink(() => setOpen(false))}</div>
          <div className="mt-6">{account}</div>
        </div>
      )}
    </>
  );
}
