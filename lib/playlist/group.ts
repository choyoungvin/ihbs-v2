import type { PlaylistItem } from "@/types/database";

export type PlaylistGroup = { date: string; title: string | null; items: PlaylistItem[] };

/**
 * 학생 화면용: 오늘(KST) 이후 날짜는 숨기고, 오늘 → 지난 날짜(최신순)로 정렬.
 * featured = 오늘 목록, 없으면 가장 최근 날짜 목록(isToday=false → "지난 방송")
 */
export function groupPlaylists(items: PlaylistItem[], today: string) {
  const map = new Map<string, PlaylistItem[]>();
  for (const it of items) {
    if (it.broadcast_date > today) continue;
    (map.get(it.broadcast_date) ?? map.set(it.broadcast_date, []).get(it.broadcast_date)!).push(it);
  }
  const groups: PlaylistGroup[] = [...map.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([date, list]) => {
      const sorted = [...list].sort((a, b) => a.display_order - b.display_order);
      return { date, title: sorted.find((i) => i.broadcast_title)?.broadcast_title ?? null, items: sorted };
    });
  const featured = groups[0] ? { ...groups[0], isToday: groups[0].date === today } : null;
  return { groups, featured };
}
