import "server-only";
import { adminContext, flash, PREVIEW_ERROR } from "@/lib/admin/crud";

/** 사연/신청곡 상태 변경 (DB 컬럼 권한상 status 외 수정 불가) */
export async function updateSubmissionStatus(table: "stories" | "song_requests", allowed: readonly string[], f: FormData, path: string): Promise<never> {
  const id = f.get("id");
  const status = f.get("status");
  const ctx = await adminContext();
  if (!ctx.ok) flash(path, ctx.error === PREVIEW_ERROR ? "preview" : "forbidden");
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id) || typeof status !== "string" || !allowed.includes(status)) flash(path, "error");
  const { error } = await ctx.supabase.from(table).update({ status }).eq("id", id);
  if (error) console.error(`[admin] status ${table} failed`, error.code);
  flash(path, error ? "error" : "updated");
}
