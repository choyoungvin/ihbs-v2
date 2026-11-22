import Link from "next/link";
import type { ReactNode } from "react";
import { FileTextIcon, MailIcon, MusicIcon } from "@/components/common/Icons";

const tile =
  "touch-target flex min-h-24 flex-col justify-between rounded-card bg-surface p-4 shadow-card transition active:scale-[0.97] active:bg-brand-soft";

function Tile({ href, icon, label }: { href: string; icon: ReactNode; label: string }) {
  return (
    <Link href={href} className={tile}>
      <span className="text-brand">{icon}</span>
      <span className="block text-body font-bold">{label}</span>
    </Link>
  );
}

/** 홈 바로가기 2×2: 신청곡 · 사연 / 대본 · 플레이리스트 (인스타그램은 하단 '건의함' 탭과 푸터에 있음) */
export function ShortcutGrid() {
  return (
    <nav aria-label="바로가기" className="grid grid-cols-2 gap-3">
      <Tile href="/request?type=song" icon={<MusicIcon />} label="신청곡 보내기" />
      <Tile href="/request?type=story" icon={<MailIcon />} label="사연 보내기" />
      <Tile href="/scripts" icon={<FileTextIcon />} label="대본 보기" />
      <Tile href="/playlist" icon={<MusicIcon />} label="오늘의 플레이리스트" />
    </nav>
  );
}
