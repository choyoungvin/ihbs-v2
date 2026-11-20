const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);
const INSTAGRAM_HOSTS = new Set(["instagram.com", "www.instagram.com"]);

/** http/https 주소만 통과. javascript:, data:, file: 등은 null. */
export function safeExternalUrl(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const value = input.trim();
  if (!value || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (!ALLOWED_PROTOCOLS.has(url.protocol)) return null;
    if (url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

/** 인스타그램 주소만 통과 (instagram.com / www.instagram.com). */
export function safeInstagramUrl(input: unknown): string | null {
  const href = safeExternalUrl(input);
  if (!href) return null;
  return INSTAGRAM_HOSTS.has(new URL(href).hostname) ? href : null;
}

export function youtubeSearchUrl(artist: string, songTitle: string): string {
  const query = `${artist ?? ""} ${songTitle ?? ""}`.trim();
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

/** 플레이리스트 곡 링크: 검증된 external_url, 없으면 유튜브 검색 링크 */
export function playlistSongUrl(item: {
  external_url?: string | null;
  artist: string;
  song_title: string;
}): string {
  return safeExternalUrl(item.external_url) ?? youtubeSearchUrl(item.artist, item.song_title);
}
