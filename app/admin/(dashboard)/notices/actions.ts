"use server";

import { adminContext, ctxFlash, dbErrorMessage, flash, type ActionState } from "@/lib/admin/crud";
import { NOTICE_FILE_BUCKET, parseAttachments, type NoticeAttachment } from "@/lib/notices/attachments";
import { KST_OFFSET_MS, getKstDateString } from "@/lib/time/kst";
import { formToObject, noticeSchema, uuid, zodFieldErrors } from "@/lib/validation/admin";

const PATH = "/admin/notices";

type Ctx = Extract<Awaited<ReturnType<typeof adminContext>>, { ok: true }>;

async function oldNotice(ctx: Ctx, id: string) {
  const { data } = await ctx.supabase
    .from("notices")
    .select("attachments, created_at")
    .eq("id", id)
    .maybeSingle<{ attachments: NoticeAttachment[] | null; created_at: string }>();
  return { attachments: data?.attachments ?? [], createdDate: data ? getKstDateString(new Date(data.created_at)) : null };
}

/** 고른 날짜 + 지금 시각(KST): 같은 날 여러 개를 옮겨 넣어도 넣은 순서가 유지된다 */
function createdAtOn(date: string): string {
  return `${date}T${new Date(Date.now() + KST_OFFSET_MS).toISOString().slice(11, 19)}+09:00`;
}

/** 더 이상 쓰지 않는 첨부 파일을 저장소에서 지운다 (실패해도 공지 저장·삭제는 이미 끝났으므로 기록만) */
async function removeFiles(ctx: Ctx, paths: string[]) {
  if (!paths.length) return;
  const { error } = await ctx.supabase.storage.from(NOTICE_FILE_BUCKET).remove(paths);
  if (error) console.error("[admin] notice file cleanup failed", error.message);
}

export async function saveNotice(_prev: ActionState, f: FormData): Promise<ActionState> {
  const id = f.get("id") ? uuid.safeParse(f.get("id")) : null;
  if (id && !id.success) return { error: "잘못된 요청입니다." };
  const parsed = noticeSchema.safeParse(formToObject(f, ["is_public"]));
  if (!parsed.success) return { error: "입력 내용을 확인해 주세요.", fieldErrors: zodFieldErrors(parsed.error) };
  const attachments = parseAttachments(f.get("attachments"));
  if (!attachments) return { error: "첨부파일 정보가 올바르지 않아요. 다시 올려 주세요." };

  // 공지는 학생에게 바로 보이므로 정국원부터
  const ctx = await adminContext("regular");
  if (!ctx.ok) return { error: ctx.error };
  const old = id ? await oldNotice(ctx, id.data) : null;
  const before = old?.attachments ?? [];
  const { created_date, ...fields } = parsed.data;
  // 날짜를 바꿨을 때만 작성일을 고친다 (그대로면 원래 시각 유지, 새 공지는 오늘이면 DB 기본값)
  const keep = created_date === (old ? old.createdDate : getKstDateString());
  const row = { ...fields, attachments, ...(keep ? {} : { created_at: createdAtOn(created_date) }) };
  const { error } = id ? await ctx.supabase.from("notices").update(row).eq("id", id.data) : await ctx.supabase.from("notices").insert(row);
  if (error) {
    console.error("[admin] save notices failed", error.code);
    return { error: dbErrorMessage(error) };
  }
  // 수정하면서 '빼기'한 첨부는 파일도 지운다
  const kept = new Set(attachments.map((a) => a.path));
  await removeFiles(ctx, before.filter((a) => !kept.has(a.path)).map((a) => a.path));
  flash(PATH, "saved");
}

/** 공지 삭제 (정국원부터): 공지와 그 첨부 파일까지 지운다 */
export async function deleteNotice(f: FormData) {
  const id = uuid.safeParse(f.get("id"));
  const ctx = await adminContext("regular");
  if (!ctx.ok) flash(PATH, ctxFlash(ctx.error));
  if (!id.success) flash(PATH, "error");
  const files = (await oldNotice(ctx, id.data)).attachments;
  const { error } = await ctx.supabase.from("notices").delete().eq("id", id.data);
  if (error) console.error("[admin] delete notices failed", error.code);
  else await removeFiles(ctx, files.map((a) => a.path));
  flash(PATH, error ? "error" : "deleted");
}
