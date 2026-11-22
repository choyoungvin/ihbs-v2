import { ExternalIcon } from "@/components/common/Icons";
import { playlistSongUrl } from "@/lib/security/safeExternalUrl";
import type { PlaylistItem } from "@/types/database";

/** 곡 제목 영역 전체가 링크: external_url(검증 통과) 또는 유튜브 검색 */
export function PlaylistSongItem({ item, index }: { item: PlaylistItem; index?: number }) {
  return (
    <li>
      <a
        href={playlistSongUrl(item)}
        target="_blank"
        rel="noopener noreferrer"
        className="touch-target flex min-h-14 items-center gap-3 rounded-control px-3 py-2.5 hover:bg-background active:bg-brand-soft"
        aria-label={`${item.artist} - ${item.song_title} 유튜브에서 듣기 (새 창)`}
      >
        {index !== undefined && <span className="w-6 shrink-0 font-mono text-caption font-bold text-brand">{String(index + 1).padStart(2, "0")}</span>}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body font-semibold">{item.song_title}</span>
          <span className="block truncate text-caption text-muted">
            {item.artist}
            {item.description && ` · ${item.description}`}
          </span>
        </span>
        <ExternalIcon width={16} height={16} className="shrink-0 text-muted" />
      </a>
    </li>
  );
}
