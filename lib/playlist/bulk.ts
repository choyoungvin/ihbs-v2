export const MAX_BULK_SONGS = 20;

export type BulkSong = { song_title: string; artist: string; external_url: string | undefined };

/**
 * 하루 목록 한 번에 입력: 한 줄에 한 곡 "곡 제목 - 가수명" (뒤에 " | 링크" 선택).
 * 곡 제목에 " - "가 들어갈 수 있으니 마지막 " - " 기준으로 나눈다. 빈 줄은 무시.
 */
export function parseBulkSongs(text: string): { songs: BulkSong[]; errors: string[] } {
  const songs: BulkSong[] = [];
  const errors: string[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const [main, link] = line.split(/\s*\|\s*/, 2);
    const cut = main.lastIndexOf(" - ");
    const song_title = cut > 0 ? main.slice(0, cut).trim() : "";
    const artist = cut > 0 ? main.slice(cut + 3).trim() : "";
    if (!song_title || !artist) errors.push(`${i + 1}번째 줄: "곡 제목 - 가수명" 형식으로 입력해 주세요.`);
    else songs.push({ song_title, artist, external_url: link?.trim() || undefined });
  });
  if (!songs.length && !errors.length) errors.push("곡을 한 줄에 하나씩 입력해 주세요.");
  if (songs.length > MAX_BULK_SONGS) errors.push(`한 번에 ${MAX_BULK_SONGS}곡까지 추가할 수 있어요.`);
  return { songs, errors };
}
