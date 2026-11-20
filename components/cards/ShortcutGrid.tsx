import Link from "next/link";
import type { ReactNode } from "react";
import { ExternalIcon, FileTextIcon, InstagramIcon, MailIcon, MusicIcon } from "@/components/common/Icons";

const tile =
  "touch-target flex min-h-24 flex-col justify-between rounded-card bg-surface p-4 shadow-card transition active:scale-[0.97] active:bg-brand-soft";

function Tile({ icon, label, sub }: { icon: ReactNode; label: string; sub?: string }) {
  return (
    <>
      <span className="text-brand">{icon}</span>
      <span>
        <span className="block text-body font-bold">{label}</span>
        {sub && <span className="block text-caption text-muted">{sub}</span>}
      </span>
    </>
  );
}

export function ShortcutGrid({ instagramUrl }: { instagramUrl: string | null }) {
  return (
    <nav aria-label="바로가기" className="grid grid-cols-2 gap-3">
      {instagramUrl ? (
        <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className={tile} aria-label="방송국 인스타그램 (새 창)">
          <Tile icon={<span className="flex items-center gap-1"><InstagramIcon /><ExternalIcon width={14} height={14} /></span>} label="인스타그램" sub="건의는 DM으로" />
        </a>
      ) : (
        <div className={`${tile} opacity-60`} aria-disabled="true">
          <Tile icon={<InstagramIcon />} label="인스타그램" sub="준비 중입니다" />
        </div>
      )}
      <Link href="/playlist" className={tile}>
        <Tile icon={<MusicIcon />} label="오늘의 플레이리스트" />
      </Link>
      <Link href="/scripts" className={tile}>
        <Tile icon={<FileTextIcon />} label="대본 보기" />
      </Link>
      <Link href="/request?type=story" className={tile}>
        <Tile icon={<MailIcon />} label="사연 보내기" />
      </Link>
      <Link href="/request?type=song" className={`${tile} col-span-2 min-h-16 flex-row items-center justify-start gap-3`}>
        <span className="text-brand"><MusicIcon /></span>
        <span className="text-body font-bold">신청곡 보내기</span>
      </Link>
    </nav>
  );
}
