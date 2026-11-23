import Link from "next/link";
import type { ReactNode } from "react";
import { FileTextIcon, InstagramIcon, MailIcon, MusicIcon } from "@/components/common/Icons";

function Tile({ href, icon, label }: { href: string; icon: ReactNode; label: string }) {
  return (
    <Link href={href} className={tileClass}>
      <span className="shrink-0 text-brand">{icon}</span>
      <span className="text-body font-bold leading-snug">{label}</span>
    </Link>
  );
}

const tileClass =
  "touch-target flex min-h-16 items-center gap-3 rounded-card bg-surface px-4 shadow-card transition active:scale-[0.98] active:bg-brand-soft";

/** 홈 바로가기 2×2: 신청곡 · 사연 / 대본 · 플레이리스트 + 맨 아래 인스타그램 (instagramUrl 은 safeInstagramUrl 로 검증된 값) */
export function ShortcutGrid({ instagramUrl }: { instagramUrl: string | null }) {
  return (
    <nav aria-label="바로가기" className="grid grid-cols-2 gap-2.5">
      <Tile href="/request?type=song" icon={<MusicIcon width={20} height={20} />} label="신청곡 보내기" />
      <Tile href="/request?type=story" icon={<MailIcon width={20} height={20} />} label="사연 보내기" />
      <Tile href="/scripts" icon={<FileTextIcon width={20} height={20} />} label="대본 보기" />
      <Tile href="/playlist" icon={<MusicIcon width={20} height={20} />} label="플레이리스트" />
      {instagramUrl && (
        <a href={instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="방송국 인스타그램 (새 창)" className={`${tileClass} col-span-2`}>
          <span className="shrink-0 text-brand">
            <InstagramIcon width={20} height={20} />
          </span>
          <span className="text-body font-bold leading-snug">Instagram</span>
          <span className="ml-auto text-caption text-muted">건의는 DM으로</span>
        </a>
      )}
    </nav>
  );
}
