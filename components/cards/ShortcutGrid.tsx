import Link from "next/link";
import type { ReactNode } from "react";
import { FileTextIcon, MailIcon, MusicIcon } from "@/components/common/Icons";

function Tile({ href, icon, label }: { href: string; icon: ReactNode; label: string }) {
  return (
    <Link
      href={href}
      className="touch-target flex min-h-16 items-center gap-3 rounded-card bg-surface px-4 shadow-card transition active:scale-[0.98] active:bg-brand-soft"
    >
      <span className="shrink-0 text-brand">{icon}</span>
      <span className="text-body font-bold leading-snug">{label}</span>
    </Link>
  );
}

/** 홈 바로가기 2×2: 신청곡 · 사연 / 대본 · 플레이리스트 (인스타그램은 하단 탭과 푸터에 있음) */
export function ShortcutGrid() {
  return (
    <nav aria-label="바로가기" className="grid grid-cols-2 gap-2.5">
      <Tile href="/request?type=song" icon={<MusicIcon width={20} height={20} />} label="신청곡 보내기" />
      <Tile href="/request?type=story" icon={<MailIcon width={20} height={20} />} label="사연 보내기" />
      <Tile href="/scripts" icon={<FileTextIcon width={20} height={20} />} label="대본 보기" />
      <Tile href="/playlist" icon={<MusicIcon width={20} height={20} />} label="플레이리스트" />
    </nav>
  );
}
