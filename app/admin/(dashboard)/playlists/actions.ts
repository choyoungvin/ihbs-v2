"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminContext, ctxFlash, dbErrorMessage, flash, saveRow, type ActionState } from "@/lib/admin/crud";
import { parseBulkSongs } from "@/lib/playlist/bulk";
import { formToObject, isValidDate, playlistSchema, uuid, zodFieldErrors } from "@/lib/validation/admin";

const PATH = "/admin/playlists";

/**
 * 하루 목록 등록·수정: 공통 정보(날짜·방송 제목·담당자) + 줄마다 한 곡. 전부 통과해야 저장.
 * original_date 가 있으면 수정: 새 목록을 먼저 넣고 성공하면 그날의 옛 곡들을 지운다 (실패해도 기존 목록은 남음).
 */
export async function saveBulkPlaylist(_prev: ActionState, f: FormData): Promise<ActionState> {
  const { songs, errors } = parseBulkSongs(String(f.get("songs") ?? ""));
  if (errors.length) return { error: "입력 내용을 확인해 주세요.", fieldErrors: { songs: errors.join(" ") } };
  const originalRaw = f.get("original_date");
  const originalDate = typeof originalRaw === "string" && isValidDate(originalRaw) ? originalRaw : null;

  const common = formToObject(f);
  const rows = [];
  for (const [i, song] of songs.entries()) {
    const parsed = playlistSchema.safeParse({ ...common, ...song, display_order: i + 1 });
    if (!parsed.success) {
      const fe = zodFieldErrors(parsed.error);
      const shared = fe.broadcast_date || fe.broadcast_title || fe.host;
      if (shared) return { error: "입력 내용을 확인해 주세요.", fieldErrors: fe };
      return { error: "입력 내용을 확인해 주세요.", fieldErrors: { songs: `${i + 1}번째 곡: ${Object.values(fe)[0]}` } };
    }
    rows.push(parsed.data);
  }

  const ctx = await adminContext();
  if (!ctx.ok) return { error: ctx.error };

  let oldIds: string[] = [];
  if (originalDate) {
    const { data: old, error: loadError } = await ctx.supabase.from("playlists").select("id, song_title, artist, description").eq("broadcast_date", originalDate);
    if (loadError) return { error: dbErrorMessage(loadError) };
    oldIds = (old ?? []).map((o) => o.id);
    // 한 줄 입력에는 '설명'이 없으니, 같은 곡(제목+가수)이면 기존 설명을 그대로 가져온다
    for (const r of rows) {
      if (r.description) continue;
      r.description = old?.find((o) => o.song_title === r.song_title && o.artist === r.artist)?.description ?? null;
    }
  }

  const { error } = await ctx.supabase.from("playlists").insert(rows);
  if (error) {
    console.error("[admin] bulk playlist failed", error.code);
    return { error: dbErrorMessage(error) };
  }
  if (oldIds.length) {
    const { error: delError } = await ctx.supabase.from("playlists").delete().in("id", oldIds);
    if (delError) console.error("[admin] old playlist cleanup failed", delError.code);
  }
  revalidatePath(PATH);
  redirect(`${PATH}?msg=saved`);
}

/** (사용 안 함) 한 곡 수정 — components/admin/PlaylistForm.tsx 와 함께 삭제 대상. PROGRESS.md '확인 필요' 참고 */
export async function savePlaylistItem(_prev: ActionState, f: FormData): Promise<ActionState> {
  const id = f.get("id") ? uuid.safeParse(f.get("id")) : null;
  if (!id?.success) return { error: "잘못된 요청입니다." };
  const parsed = playlistSchema.safeParse(formToObject(f));
  if (!parsed.success) return { error: "입력 내용을 확인해 주세요.", fieldErrors: zodFieldErrors(parsed.error) };
  return saveRow("playlists", id.data, parsed.data, PATH);
}

/** 그날 플레이리스트 전체 삭제 */
export async function deletePlaylistDate(f: FormData) {
  const date = f.get("date");
  // shortcut: 수정이 '옛 줄 지우기'라 DB 는 방송국원 전체 삭제를 허용한다. 날짜 통째 삭제는 여기(서버 액션)에서만 정국원부터로 막음
  const ctx = await adminContext("regular");
  if (!ctx.ok) flash(PATH, ctxFlash(ctx.error));
  if (typeof date !== "string" || !isValidDate(date)) flash(PATH, "error");
  const { error } = await ctx.supabase.from("playlists").delete().eq("broadcast_date", date);
  if (error) console.error("[admin] delete playlist date failed", error.code);
  flash(PATH, error ? "error" : "deleted");
}
