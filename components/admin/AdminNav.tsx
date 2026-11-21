"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "대시보드" },
  { href: "/admin/schedules", label: "방송 스케줄" },
  { href: "/admin/scripts", label: "대본" },
  { href: "/admin/playlists", label: "플레이리스트" },
  { href: "/admin/stories", label: "사연" },
  { href: "/admin/song-requests", label: "신청곡" },
  { href: "/admin/notices", label: "공지" },
  { href: "/admin/members", label: "방송국원", superOnly: true },
  { href: "/admin/settings", label: "설정" },
  { href: "/admin/account", label: "내 계정" },
];

export function AdminNav({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="관리자 메뉴" className="-mx-5 overflow-x-auto px-5 lg:mx-0 lg:overflow-visible lg:px-0">
      <ul className="flex gap-2 lg:flex-col lg:gap-1">
        {ITEMS.filter((i) => !i.superOnly || isSuperAdmin).map((item) => {
          const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`touch-target flex min-h-11 items-center whitespace-nowrap rounded-control px-4 text-caption font-semibold lg:text-body ${
                  active ? "bg-brand text-white" : "bg-surface text-muted hover:bg-brand-soft hover:text-brand"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
