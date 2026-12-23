"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminContext, ctxFlash, dbErrorMessage, flash, saveRow, type ActionState } from "@/lib/admin/crud";
import { parseBulkSongs } from "@/lib/playlist/bulk";
import { formToObject, isValidDate, playlistSchema, uuid, zodFieldErrors } from "@/lib/validation/admin";

const PATH = "/admin/playlists";

/**
 * 하루 목록 등록·수정: 공통 정보(날짜·방송 제목·담당자) + 줄마다 한 곡. 전부 통과해야 저장.
 * 수정 시 폼을 열 때의 곡 ID로 동시 수정 여부를 확인한다.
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

  const ids = f.getAll("original_id");
  if ((originalRaw && !originalDate) || ids.some((id) => !uuid.safeParse(id).success)) {
    return { error: "잘못된 요청입니다." };
  }
  const { error } = await ctx.supabase.rpc("save_playlist_day", {
    p_date: rows[0].broadcast_date,
    p_original: originalDate,
    p_ids: ids,
    p_songs: rows,
  });
  if (error) {
    if (error.message.includes("playlist_changed")) return { error: "목록이 변경됐어요. 다시 열어 확인해 주세요." };
    if (error.message.includes("playlist_exists")) return { error: "이미 등록된 날짜예요. 해당 날짜의 수정 화면을 이용해 주세요." };
    return { error: dbErrorMessage(error) };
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
  const ctx = await adminContext("regular");
  if (!ctx.ok) flash(PATH, ctxFlash(ctx.error));
  if (typeof date !== "string" || !isValidDate(date)) flash(PATH, "error");
  const { error } = await ctx.supabase.from("playlists").delete().eq("broadcast_date", date);
  if (error) console.error("[admin] delete playlist date failed", error.code);
  flash(PATH, error ? "error" : "deleted");
}
