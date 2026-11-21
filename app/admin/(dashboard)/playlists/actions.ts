"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminContext, dbErrorMessage, deleteById, saveRow, type ActionState } from "@/lib/admin/crud";
import { parseBulkSongs } from "@/lib/playlist/bulk";
import { formToObject, playlistSchema, uuid, zodFieldErrors } from "@/lib/validation/admin";

const PATH = "/admin/playlists";

export async function savePlaylistItem(_prev: ActionState, f: FormData): Promise<ActionState> {
  const id = f.get("id") ? uuid.safeParse(f.get("id")) : null;
  if (id && !id.success) return { error: "잘못된 요청입니다." };
  const parsed = playlistSchema.safeParse(formToObject(f));
  if (!parsed.success) return { error: "입력 내용을 확인해 주세요.", fieldErrors: zodFieldErrors(parsed.error) };
  return saveRow("playlists", id?.data ?? null, parsed.data, PATH);
}

export async function deletePlaylistItem(f: FormData) {
  await deleteById("playlists", f, PATH);
}

/** 하루 목록 한 번에 추가: 공통 정보(날짜·방송 제목·담당자) + 줄마다 한 곡. 전부 통과해야 한 번에 저장 */
export async function saveBulkPlaylist(_prev: ActionState, f: FormData): Promise<ActionState> {
  const { songs, errors } = parseBulkSongs(String(f.get("songs") ?? ""));
  if (errors.length) return { error: "입력 내용을 확인해 주세요.", fieldErrors: { songs: errors.join(" ") } };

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
  const { error } = await ctx.supabase.from("playlists").insert(rows);
  if (error) {
    console.error("[admin] bulk playlist failed", error.code);
    return { error: dbErrorMessage(error) };
  }
  revalidatePath(PATH);
  redirect(`${PATH}?msg=saved`);
}
