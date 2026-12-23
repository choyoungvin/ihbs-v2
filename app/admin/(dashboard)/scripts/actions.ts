"use server";

import { adminContext, ctxFlash, dbErrorMessage, flash, type ActionState } from "@/lib/admin/crud";
import { STORED_FILE_PATTERN } from "@/lib/scripts/fileTypes";
import { isRegularStaff } from "@/lib/auth/permissions";
import { occursOn } from "@/lib/broadcast/resolveStatus";
import { formToObject, scriptSchema, uuid, zodFieldErrors } from "@/lib/validation/admin";
import type { Broadcast } from "@/types/database";

const PATH = "/admin/scripts";
const BUCKET = "scripts";

export async function saveScript(_prev: ActionState, f: FormData): Promise<ActionState> {
  const idRaw = f.get("id");
  const id = idRaw ? uuid.safeParse(idRaw) : null;
  if (id && !id.success) return { error: "잘못된 요청입니다." };
  const parsed = scriptSchema.safeParse(formToObject(f, ["is_public"]));
  if (!parsed.success) return { error: "입력 내용을 확인해 주세요.", fieldErrors: zodFieldErrors(parsed.error) };

  const ctx = await adminContext();
  if (!ctx.ok) return { error: ctx.error };
  const row: Partial<typeof parsed.data> & { title?: string; corner_name?: string | null } = { ...parsed.data };
  // 수습국원은 공개 승인을 바꿀 수 없다: 새 대본은 비공개, 수정할 때는 기존 값 유지 (DB 트리거가 다시 막음)
  if (!isRegularStaff(ctx.profile)) {
    if (id) delete row.is_public;
    else row.is_public = false;
  }

  if (row.broadcast_id) {
    const { data: b } = await ctx.supabase.from("broadcasts").select("*").eq("id", row.broadcast_id).maybeSingle<Broadcast>();
    if (!b) return { error: "입력 내용을 확인해 주세요.", fieldErrors: { broadcast_id: "연결할 방송을 찾을 수 없어요." } };
    if (!occursOn(b, row.broadcast_date!))
      return { error: "입력 내용을 확인해 주세요.", fieldErrors: { broadcast_date: "선택한 방송은 이 날짜에 편성되어 있지 않아요." } };
    row.title = b.corner_name || b.title;
    row.corner_name = b.corner_name;
  } else if (!id) {
    // 방송에 연결하지 않은 새 대본은 파일 이름을 제목으로 (수정할 때는 기존 제목 유지)
    row.title = row.file_name?.replace(/\.[^.]+$/, "").trim().slice(0, 100) || "대본";
  }

  let oldPath: string | null = null;
  if (id) {
    const { data: old } = await ctx.supabase.from("scripts").select("file_path").eq("id", id.data).maybeSingle<{ file_path: string | null }>();
    oldPath = old?.file_path ?? null;
  }

  const { error } = id
    ? await ctx.supabase.from("scripts").update(row).eq("id", id.data).select("id").single()
    : await ctx.supabase.from("scripts").insert(row);
  if (error) {
    console.error("[admin] save script failed", error.code);
    return { error: dbErrorMessage(error) };
  }
  // 수습국원 교체 시 이전 원본은 정국원 검토용으로 보존한다.
  if (isRegularStaff(ctx.profile) && oldPath && oldPath !== row.file_path && STORED_FILE_PATTERN.test(oldPath)) {
    const { data } = await ctx.supabase.from("scripts").select("id").eq("file_path", oldPath).limit(1);
    if (data?.length === 0) {
      const { error } = await ctx.supabase.storage.from(BUCKET).remove([oldPath]);
      if (error) console.error("[scripts] cleanup failed", error.name);
    }
  }
  flash(PATH, "saved");
}

export async function deleteScript(f: FormData) {
  const id = uuid.safeParse(f.get("id"));
  const ctx = await adminContext("regular");
  if (!ctx.ok) flash(PATH, ctxFlash(ctx.error));
  if (!id.success) flash(PATH, "error");
  const { data: old } = await ctx.supabase.from("scripts").select("file_path").eq("id", id.data).maybeSingle<{ file_path: string | null }>();
  const { error } = await ctx.supabase.from("scripts").delete().eq("id", id.data);
  if (!error && old?.file_path) await ctx.supabase.storage.from(BUCKET).remove([old.file_path]);
  flash(PATH, error ? "error" : "deleted");
}
